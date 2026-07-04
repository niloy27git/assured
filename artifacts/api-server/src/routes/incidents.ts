import { Router, type IRouter } from "express";
import { db, incidentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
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

// Reg 176 notification windows by category (hours)
const NOTIFICATION_WINDOWS: Record<string, number> = {
  serious_injury: 24,
  death: 24,
  missing_child: 24,
  emergency: 24,
  illness: 24 * 7, // 7 days
  natural_disaster: 24,
  other: 24 * 7,
};

const REG176_REQUIRED = ["serious_injury", "death", "missing_child", "emergency"];

const router: IRouter = Router();

function computeHoursUntilDeadline(deadline: Date | null): number | null {
  if (!deadline) return null;
  const diff = deadline.getTime() - Date.now();
  return Math.max(0, diff / (1000 * 60 * 60));
}

function mapIncident(i: typeof incidentsTable.$inferSelect) {
  return {
    ...i,
    hoursUntilDeadline: computeHoursUntilDeadline(i.notificationDeadline),
  };
}

router.get("/incidents", async (req, res): Promise<void> => {
  const params = ListIncidentsQueryParams.safeParse(req.query);
  let rows = await db.select().from(incidentsTable);

  // Auto-mark overdue
  const now = new Date();
  for (const inc of rows) {
    if (
      inc.status === "open" &&
      inc.requiresNotification &&
      inc.notificationDeadline &&
      new Date(inc.notificationDeadline) < now
    ) {
      await db.update(incidentsTable).set({ status: "overdue" }).where(eq(incidentsTable.id, inc.id));
      inc.status = "overdue";
    }
  }

  if (params.success && params.data.status) {
    rows = rows.filter((r) => r.status === params.data.status);
  }
  res.json(rows.map(mapIncident));
});

router.post("/incidents", async (req, res): Promise<void> => {
  const parsed = CreateIncidentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const requiresNotification = REG176_REQUIRED.includes(parsed.data.category);
  const windowHours = NOTIFICATION_WINDOWS[parsed.data.category] ?? 24;
  const notificationDeadline = requiresNotification
    ? new Date(new Date(parsed.data.occurredAt).getTime() + windowHours * 60 * 60 * 1000)
    : null;

  const [inc] = await db.insert(incidentsTable).values({
    ...parsed.data,
    requiresNotification,
    notificationWindowHours: requiresNotification ? windowHours : null,
    notificationDeadline,
    reg176Category: requiresNotification ? `Reg 176 - ${parsed.data.category.replace(/_/g, " ")}` : null,
  }).returning();

  await logAction({ action: "create", entity: "incident", entityId: String(inc.id), actor: "user", detail: inc.title });
  res.status(201).json(mapIncident(inc));
});

router.get("/incidents/:id", async (req, res): Promise<void> => {
  const params = GetIncidentParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [inc] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, params.data.id));
  if (!inc) { res.status(404).json({ error: "Incident not found" }); return; }
  res.json(mapIncident(inc));
});

router.patch("/incidents/:id", async (req, res): Promise<void> => {
  const params = UpdateIncidentParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateIncidentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [inc] = await db.update(incidentsTable).set(parsed.data).where(eq(incidentsTable.id, params.data.id)).returning();
  if (!inc) { res.status(404).json({ error: "Incident not found" }); return; }
  await logAction({ action: "update", entity: "incident", entityId: String(inc.id), actor: "user" });
  res.json(mapIncident(inc));
});

router.post("/incidents/:id/mark-notified", async (req, res): Promise<void> => {
  const params = MarkIncidentNotifiedParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = MarkIncidentNotifiedBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [inc] = await db
    .update(incidentsTable)
    .set({ status: "notified", notifiedAt: new Date(), notifiedBy: parsed.data.submittedBy })
    .where(eq(incidentsTable.id, params.data.id))
    .returning();
  if (!inc) { res.status(404).json({ error: "Incident not found" }); return; }
  await logAction({
    action: "mark_notified",
    entity: "incident",
    entityId: String(inc.id),
    actor: parsed.data.submittedBy,
    detail: parsed.data.notes ?? "Regulator notified",
  });
  res.json(mapIncident(inc));
});

export default router;
