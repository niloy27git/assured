import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { toCamel, mapToCamel } from "../lib/camel";
import { logAction } from "../lib/audit";
import {
  CreateIncidentBody,
  UpdateIncidentBody,
  UpdateIncidentParams,
  GetIncidentParams,
  ListIncidentsQueryParams,
  MarkIncidentNotifiedParams,
  MarkIncidentNotifiedBody,
} from "@workspace/api-zod";

const NOTIFICATION_WINDOWS: Record<string, number> = {
  serious_injury: 24,
  death: 24,
  missing_child: 24,
  emergency: 24,
  illness: 24 * 7,
  natural_disaster: 24,
  other: 24 * 7,
};

const REG176_REQUIRED = ["serious_injury", "death", "missing_child", "emergency"];

const router: IRouter = Router();

function computeHoursUntilDeadline(deadline: string | null): number | null {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  return Math.max(0, diff / (1000 * 60 * 60));
}

function mapIncident(i: Record<string, unknown>): Record<string, unknown> {
  return {
    ...toCamel(i),
    hoursUntilDeadline: computeHoursUntilDeadline(i.notification_deadline as string | null),
  };
}

router.get("/incidents", async (req, res): Promise<void> => {
  const params = ListIncidentsQueryParams.safeParse(req.query);
  const { data: rows, error } = await supabase.from("incidents").select("*");
  if (error) { res.status(500).json({ error: error.message }); return; }

  const now = new Date();
  const mutableRows = rows as Record<string, unknown>[];
  for (const inc of mutableRows) {
    if (
      inc.status === "open" &&
      inc.requires_notification &&
      inc.notification_deadline &&
      new Date(inc.notification_deadline as string) < now
    ) {
      await supabase.from("incidents").update({ status: "overdue" }).eq("id", inc.id);
      inc.status = "overdue";
    }
  }

  let filtered = mutableRows;
  if (params.success && params.data.status) {
    filtered = mutableRows.filter((r) => r.status === params.data.status);
  }
  res.json(filtered.map(mapIncident));
});

router.post("/incidents", async (req, res): Promise<void> => {
  const parsed = CreateIncidentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const requiresNotification = REG176_REQUIRED.includes(parsed.data.category);
  const windowHours = NOTIFICATION_WINDOWS[parsed.data.category] ?? 24;
  const notificationDeadline = requiresNotification
    ? new Date(new Date(String(parsed.data.occurredAt)).getTime() + windowHours * 60 * 60 * 1000)
    : null;

  const { data: rows, error } = await supabase
    .from("incidents")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      category: parsed.data.category,
      reg176_category: requiresNotification ? `Reg 176 - ${parsed.data.category.replace(/_/g, " ")}` : null,
      requires_notification: requiresNotification,
      notification_window_hours: requiresNotification ? windowHours : null,
      notification_deadline: notificationDeadline?.toISOString() ?? null,
      status: "open",
      occurred_at: String(parsed.data.occurredAt),
    })
    .select();
  if (error || !rows?.length) { res.status(500).json({ error: error?.message ?? "Insert failed" }); return; }

  const inc = rows[0] as Record<string, unknown>;
  await logAction({ action: "create", entity: "incident", entityId: String(inc.id), actor: "user", detail: inc.title as string });
  res.status(201).json(mapIncident(inc));
});

router.get("/incidents/:id", async (req, res): Promise<void> => {
  const params = GetIncidentParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const { data, error } = await supabase.from("incidents").select("*").eq("id", params.data.id).single();
  if (error || !data) { res.status(404).json({ error: "Incident not found" }); return; }
  res.json(mapIncident(data as Record<string, unknown>));
});

router.patch("/incidents/:id", async (req, res): Promise<void> => {
  const params = UpdateIncidentParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateIncidentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updateFields.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.status !== undefined) updateFields.status = parsed.data.status;

  const { data: rows, error } = await supabase.from("incidents").update(updateFields).eq("id", params.data.id).select();
  if (error || !rows?.length) { res.status(404).json({ error: "Incident not found" }); return; }
  await logAction({ action: "update", entity: "incident", entityId: String(params.data.id), actor: "user" });
  res.json(mapIncident(rows[0] as Record<string, unknown>));
});

router.post("/incidents/:id/mark-notified", async (req, res): Promise<void> => {
  const params = MarkIncidentNotifiedParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = MarkIncidentNotifiedBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { data: rows, error } = await supabase
    .from("incidents")
    .update({
      status: "notified",
      notified_at: new Date().toISOString(),
      notified_by: parsed.data.submittedBy,
    })
    .eq("id", params.data.id)
    .select();
  if (error || !rows?.length) { res.status(404).json({ error: "Incident not found" }); return; }
  await logAction({
    action: "mark_notified",
    entity: "incident",
    entityId: String(params.data.id),
    actor: parsed.data.submittedBy,
    detail: parsed.data.notes ?? "Regulator notified",
  });
  res.json(mapIncident(rows[0] as Record<string, unknown>));
});

export default router;
