import { Router, type IRouter } from "express";
import { db, policiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logAction } from "../lib/audit";
import {
  CreatePolicyBody,
  UpdatePolicyBody,
  UpdatePolicyParams,
  GetPolicyParams,
  ListPoliciesQueryParams,
  FlagPolicySupersededParams,
  FlagPolicySupersededBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/policies", async (req, res): Promise<void> => {
  const params = ListPoliciesQueryParams.safeParse(req.query);
  let rows = await db.select().from(policiesTable);
  if (params.success && params.data.status) {
    rows = rows.filter((r) => r.status === params.data.status);
  }
  res.json(rows);
});

router.post("/policies", async (req, res): Promise<void> => {
  const parsed = CreatePolicyBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const reviewDue = new Date();
  reviewDue.setDate(reviewDue.getDate() + (parsed.data.reviewCadenceDays ?? 365));

  const [policy] = await db.insert(policiesTable).values({
    ...parsed.data,
    nextReviewDue: reviewDue,
  }).returning();
  await logAction({ action: "create", entity: "policy", entityId: String(policy.id), actor: "user", detail: policy.title });
  res.status(201).json(policy);
});

router.get("/policies/:id", async (req, res): Promise<void> => {
  const params = GetPolicyParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [policy] = await db.select().from(policiesTable).where(eq(policiesTable.id, params.data.id));
  if (!policy) { res.status(404).json({ error: "Policy not found" }); return; }
  res.json(policy);
});

router.patch("/policies/:id", async (req, res): Promise<void> => {
  const params = UpdatePolicyParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdatePolicyBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateData: Partial<typeof parsed.data> & { nextReviewDue?: Date } = { ...parsed.data };
  if (parsed.data.lastReviewedAt) {
    const nextReview = new Date(parsed.data.lastReviewedAt);
    const existing = await db.select().from(policiesTable).where(eq(policiesTable.id, params.data.id));
    const cadence = existing[0]?.reviewCadenceDays ?? 365;
    nextReview.setDate(nextReview.getDate() + cadence);
    updateData.nextReviewDue = nextReview;
    updateData.status = "current" as const;
  }

  const [policy] = await db.update(policiesTable).set(updateData).where(eq(policiesTable.id, params.data.id)).returning();
  if (!policy) { res.status(404).json({ error: "Policy not found" }); return; }
  await logAction({ action: "update", entity: "policy", entityId: String(policy.id), actor: "user" });
  res.json(policy);
});

router.post("/policies/:id/flag-superseded", async (req, res): Promise<void> => {
  const params = FlagPolicySupersededParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = FlagPolicySupersededBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [policy] = await db
    .update(policiesTable)
    .set({ status: "superseded", supersededReason: parsed.data.reason })
    .where(eq(policiesTable.id, params.data.id))
    .returning();
  if (!policy) { res.status(404).json({ error: "Policy not found" }); return; }
  await logAction({ action: "flag_superseded", entity: "policy", entityId: String(policy.id), actor: "user", detail: parsed.data.reason });
  res.json(policy);
});

export default router;
