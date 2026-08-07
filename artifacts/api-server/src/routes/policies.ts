import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { toCamel, mapToCamel } from "../lib/camel";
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
  let query = supabase.from("policies").select("*");
  if (params.success && params.data.status) {
    query = query.eq("status", params.data.status);
  }
  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(mapToCamel((data ?? []) as Record<string, unknown>[]));
});

router.post("/policies", async (req, res): Promise<void> => {
  const parsed = CreatePolicyBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const reviewDue = new Date();
  reviewDue.setDate(reviewDue.getDate() + (parsed.data.reviewCadenceDays ?? 365));

  const { data: rows, error } = await supabase
    .from("policies")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: parsed.data.status ?? "current",
      obligation_ref: parsed.data.obligationRef ?? null,
      review_cadence_days: parsed.data.reviewCadenceDays ?? 365,
      last_reviewed_at: parsed.data.lastReviewedAt ? String(parsed.data.lastReviewedAt) : null,
      next_review_due: reviewDue.toISOString(),
      current_version: 1,
    })
    .select();
  if (error || !rows?.length) { res.status(500).json({ error: error?.message ?? "Insert failed" }); return; }

  const policy = toCamel(rows[0] as Record<string, unknown>);
  await logAction({ action: "create", entity: "policy", entityId: String(rows[0].id), actor: "user", detail: parsed.data.title });
  res.status(201).json(policy);
});

router.get("/policies/:id", async (req, res): Promise<void> => {
  const params = GetPolicyParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const { data, error } = await supabase.from("policies").select("*").eq("id", params.data.id).single();
  if (error || !data) { res.status(404).json({ error: "Policy not found" }); return; }
  res.json(toCamel(data as Record<string, unknown>));
});

router.patch("/policies/:id", async (req, res): Promise<void> => {
  const params = UpdatePolicyParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdatePolicyBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updateFields.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.status !== undefined) updateFields.status = parsed.data.status;
  if (parsed.data.obligationRef !== undefined) updateFields.obligation_ref = parsed.data.obligationRef;
  if (parsed.data.reviewCadenceDays !== undefined) updateFields.review_cadence_days = parsed.data.reviewCadenceDays;
  if (parsed.data.lastReviewedAt !== undefined) {
    updateFields.last_reviewed_at = String(parsed.data.lastReviewedAt);
    updateFields.status = "current";
    const { data: existing } = await supabase.from("policies").select("review_cadence_days").eq("id", params.data.id).single();
    const cadence = (existing as Record<string, unknown>)?.review_cadence_days as number ?? 365;
    const nextReview = new Date(parsed.data.lastReviewedAt as Date);
    nextReview.setDate(nextReview.getDate() + cadence);
    updateFields.next_review_due = nextReview.toISOString();
  }

  const { data: rows, error } = await supabase.from("policies").update(updateFields).eq("id", params.data.id).select();
  if (error || !rows?.length) { res.status(404).json({ error: "Policy not found" }); return; }
  await logAction({ action: "update", entity: "policy", entityId: String(params.data.id), actor: "user" });
  res.json(toCamel(rows[0] as Record<string, unknown>));
});

router.post("/policies/:id/flag-superseded", async (req, res): Promise<void> => {
  const params = FlagPolicySupersededParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = FlagPolicySupersededBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { data: rows, error } = await supabase
    .from("policies")
    .update({ status: "superseded", superseded_reason: parsed.data.reason })
    .eq("id", params.data.id)
    .select();
  if (error || !rows?.length) { res.status(404).json({ error: "Policy not found" }); return; }
  await logAction({ action: "flag_superseded", entity: "policy", entityId: String(params.data.id), actor: "user", detail: parsed.data.reason });
  res.json(toCamel(rows[0] as Record<string, unknown>));
});

export default router;
