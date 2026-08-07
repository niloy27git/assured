import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { toCamel, mapToCamel } from "../lib/camel";
import { logAction } from "../lib/audit";
import {
  CreateApprovalRequestBody,
  DecideApprovalBody,
  DecideApprovalParams,
  ListApprovalRequestsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/approvals", async (req, res): Promise<void> => {
  const params = ListApprovalRequestsQueryParams.safeParse(req.query);
  let query = supabase.from("approval_requests").select("*");
  if (params.success && params.data.status) {
    query = query.eq("status", params.data.status);
  }
  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }

  const rows = (data ?? []) as Record<string, unknown>[];
  rows.sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline as string).getTime() - new Date(b.deadline as string).getTime();
  });

  res.json(mapToCamel(rows));
});

router.post("/approvals", async (req, res): Promise<void> => {
  const parsed = CreateApprovalRequestBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { data: rows, error } = await supabase
    .from("approval_requests")
    .insert({
      action_type: parsed.data.actionType,
      description: parsed.data.description,
      risk_tier: parsed.data.riskTier ?? 1,
      status: "pending",
      requested_by: parsed.data.requestedBy,
      entity_type: parsed.data.entityType ?? null,
      entity_id: parsed.data.entityId ?? null,
      deadline: parsed.data.deadline ? String(parsed.data.deadline) : null,
    })
    .select();
  if (error || !rows?.length) { res.status(500).json({ error: error?.message ?? "Insert failed" }); return; }

  const req_ = toCamel(rows[0] as Record<string, unknown>);
  await logAction({
    action: "create",
    entity: "approval_request",
    entityId: String(rows[0].id),
    actor: parsed.data.requestedBy,
    detail: parsed.data.actionType,
  });
  res.status(201).json(req_);
});

router.post("/approvals/:id/decide", async (req, res): Promise<void> => {
  const params = DecideApprovalParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = DecideApprovalBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { data: rows, error } = await supabase
    .from("approval_requests")
    .update({
      status: parsed.data.decision,
      decided_by: parsed.data.decidedBy,
      decided_at: new Date().toISOString(),
      notes: parsed.data.notes ?? null,
    })
    .eq("id", params.data.id)
    .select();
  if (error || !rows?.length) { res.status(404).json({ error: "Approval request not found" }); return; }

  await logAction({
    action: parsed.data.decision,
    entity: "approval_request",
    entityId: String(params.data.id),
    actor: parsed.data.decidedBy,
    detail: parsed.data.notes ?? parsed.data.decision,
  });
  res.json(toCamel(rows[0] as Record<string, unknown>));
});

export default router;
