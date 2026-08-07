import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { toCamel, mapToCamel } from "../lib/camel";
import { logAction } from "../lib/audit";
import {
  CreateObligationBody,
  UpdateObligationBody,
  UpdateObligationParams,
  GetObligationParams,
  ListObligationsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/obligations", async (req, res): Promise<void> => {
  const params = ListObligationsQueryParams.safeParse(req.query);
  let query = supabase.from("obligations").select("*");
  if (params.success) {
    if (params.data.status) query = query.eq("status", params.data.status);
    if (params.data.area) query = query.eq("quality_area", params.data.area);
  }
  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(mapToCamel((data ?? []) as Record<string, unknown>[]));
});

router.post("/obligations", async (req, res): Promise<void> => {
  const parsed = CreateObligationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { data: rows, error } = await supabase
    .from("obligations")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      source_type: parsed.data.sourceType,
      source_ref: parsed.data.sourceRef,
      status: parsed.data.status ?? "unknown",
      owning_agent: parsed.data.owningAgent,
      quality_area: parsed.data.qualityArea ?? null,
      evidence_count: 0,
    })
    .select();
  if (error || !rows?.length) { res.status(500).json({ error: error?.message ?? "Insert failed" }); return; }

  const ob = toCamel(rows[0] as Record<string, unknown>);
  await logAction({ action: "create", entity: "obligation", entityId: String(rows[0].id), actor: "user", detail: parsed.data.title });
  res.status(201).json(ob);
});

router.get("/obligations/:id", async (req, res): Promise<void> => {
  const params = GetObligationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const { data, error } = await supabase.from("obligations").select("*").eq("id", params.data.id).single();
  if (error || !data) { res.status(404).json({ error: "Obligation not found" }); return; }
  res.json(toCamel(data as Record<string, unknown>));
});

router.patch("/obligations/:id", async (req, res): Promise<void> => {
  const params = UpdateObligationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateObligationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updateFields.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.status !== undefined) updateFields.status = parsed.data.status;
  if (parsed.data.qualityArea !== undefined) updateFields.quality_area = parsed.data.qualityArea;

  const { data: rows, error } = await supabase.from("obligations").update(updateFields).eq("id", params.data.id).select();
  if (error || !rows?.length) { res.status(404).json({ error: "Obligation not found" }); return; }
  await logAction({ action: "update", entity: "obligation", entityId: String(params.data.id), actor: "user" });
  res.json(toCamel(rows[0] as Record<string, unknown>));
});

export default router;
