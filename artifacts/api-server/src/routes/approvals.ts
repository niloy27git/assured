import { Router, type IRouter } from "express";
import { db, approvalRequestsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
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
  let rows = await db.select().from(approvalRequestsTable);
  if (params.success && params.data.status) {
    rows = rows.filter((r) => r.status === params.data.status);
  }
  // Sort by deadline urgency (nulls last)
  rows.sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });
  res.json(rows);
});

router.post("/approvals", async (req, res): Promise<void> => {
  const parsed = CreateApprovalRequestBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [req_] = await db.insert(approvalRequestsTable).values(parsed.data).returning();
  await logAction({ action: "create", entity: "approval_request", entityId: String(req_.id), actor: parsed.data.requestedBy, detail: parsed.data.actionType });
  res.status(201).json(req_);
});

router.post("/approvals/:id/decide", async (req, res): Promise<void> => {
  const params = DecideApprovalParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = DecideApprovalBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [result] = await db
    .update(approvalRequestsTable)
    .set({
      status: parsed.data.decision,
      decidedBy: parsed.data.decidedBy,
      decidedAt: new Date(),
      notes: parsed.data.notes ?? null,
    })
    .where(eq(approvalRequestsTable.id, params.data.id))
    .returning();
  if (!result) { res.status(404).json({ error: "Approval request not found" }); return; }
  await logAction({
    action: parsed.data.decision,
    entity: "approval_request",
    entityId: String(result.id),
    actor: parsed.data.decidedBy,
    detail: parsed.data.notes ?? parsed.data.decision,
  });
  res.json(result);
});

export default router;
