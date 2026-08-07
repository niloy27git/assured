import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { toCamel, mapToCamel } from "../lib/camel";
import { logAction } from "../lib/audit";
import {
  CreateRecordItemBody,
  UpdateRecordItemBody,
  UpdateRecordItemParams,
  ListRecordItemsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const CATEGORIES = ["enrolment", "wwcc", "staff", "medical", "attendance"] as const;

function computePosture(complete: number, total: number, missing: number): "green" | "amber" | "red" {
  if (missing > 0) return "red";
  if (total > 0 && complete < total) return "amber";
  return "green";
}

router.get("/records/readiness", async (req, res): Promise<void> => {
  const { data: rows, error } = await supabase.from("record_items").select("*");
  if (error) { res.status(500).json({ error: error.message }); return; }

  const categories = CATEGORIES.map((cat) => {
    const items = (rows ?? []).filter((r) => r.category === cat);
    const complete = items.filter((r) => r.status === "complete").length;
    const missing = items.filter((r) => r.status === "missing" || r.status === "expired").length;
    const expiring = items.filter((r) => r.status === "expiring").length;
    const total = items.length;
    return {
      category: cat,
      total,
      complete,
      missing,
      expiring,
      posture: computePosture(complete, total, missing),
    };
  });

  const totalItems = (rows ?? []).length;
  const completeItems = (rows ?? []).filter((r) => r.status === "complete").length;
  const overallScore = totalItems > 0 ? Math.round((completeItems / totalItems) * 100) : 100;
  const missingAny = (rows ?? []).some((r) => r.status === "missing" || r.status === "expired");
  const expiringAny = (rows ?? []).some((r) => r.status === "expiring");
  const overallPosture: "green" | "amber" | "red" = missingAny ? "red" : expiringAny ? "amber" : "green";

  res.json({ overallScore, overallPosture, categories });
});

router.get("/records/items", async (req, res): Promise<void> => {
  const params = ListRecordItemsQueryParams.safeParse(req.query);
  let query = supabase.from("record_items").select("*");
  if (params.success) {
    if (params.data.category) query = query.eq("category", params.data.category);
    if (params.data.status) query = query.eq("status", params.data.status);
  }
  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(mapToCamel((data ?? []) as Record<string, unknown>[]));
});

router.post("/records/items", async (req, res): Promise<void> => {
  const parsed = CreateRecordItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { data: rows, error } = await supabase
    .from("record_items")
    .insert({
      category: parsed.data.category,
      subject: parsed.data.subject,
      description: parsed.data.description ?? null,
      status: parsed.data.status ?? "complete",
      expiry_date: parsed.data.expiryDate ? String(parsed.data.expiryDate) : null,
      notes: parsed.data.notes ?? null,
    })
    .select();
  if (error || !rows?.length) { res.status(500).json({ error: error?.message ?? "Insert failed" }); return; }

  const item = toCamel(rows[0] as Record<string, unknown>);
  await logAction({ action: "create", entity: "record_item", entityId: String(rows[0].id), actor: "user", detail: parsed.data.subject });
  res.status(201).json(item);
});

router.patch("/records/items/:id", async (req, res): Promise<void> => {
  const params = UpdateRecordItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateRecordItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.category !== undefined) updateFields.category = parsed.data.category;
  if (parsed.data.subject !== undefined) updateFields.subject = parsed.data.subject;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.status !== undefined) updateFields.status = parsed.data.status;
  if (parsed.data.expiryDate !== undefined) updateFields.expiry_date = parsed.data.expiryDate ? String(parsed.data.expiryDate) : null;
  if (parsed.data.notes !== undefined) updateFields.notes = parsed.data.notes;

  const { data: rows, error } = await supabase.from("record_items").update(updateFields).eq("id", params.data.id).select();
  if (error || !rows?.length) { res.status(404).json({ error: "Record item not found" }); return; }
  await logAction({ action: "update", entity: "record_item", entityId: String(params.data.id), actor: "user" });
  res.json(toCamel(rows[0] as Record<string, unknown>));
});

export default router;
