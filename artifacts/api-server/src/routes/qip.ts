import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { toCamel, mapToCamel } from "../lib/camel";
import { logAction } from "../lib/audit";
import {
  CreateQipItemBody,
  UpdateQipItemBody,
  UpdateQipItemParams,
  ListQipItemsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const NQS_AREAS = ["QA1", "QA2", "QA3", "QA4", "QA5", "QA6", "QA7"] as const;

router.get("/qip", async (req, res): Promise<void> => {
  const params = ListQipItemsQueryParams.safeParse(req.query);
  let query = supabase.from("qip_items").select("*");
  if (params.success && params.data.qualityArea) {
    query = query.eq("quality_area", params.data.qualityArea);
  }
  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(mapToCamel((data ?? []) as Record<string, unknown>[]));
});

router.post("/qip", async (req, res): Promise<void> => {
  const parsed = CreateQipItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { data: rows, error } = await supabase
    .from("qip_items")
    .insert({
      quality_area: parsed.data.qualityArea,
      element: parsed.data.element,
      goal: parsed.data.goal,
      strategies: parsed.data.strategies ?? null,
      progress: parsed.data.progress ?? "not_started",
      evidence_notes: parsed.data.evidenceNotes ?? null,
      target_date: parsed.data.targetDate ? String(parsed.data.targetDate) : null,
    })
    .select();
  if (error || !rows?.length) { res.status(500).json({ error: error?.message ?? "Insert failed" }); return; }

  const item = toCamel(rows[0] as Record<string, unknown>);
  await logAction({ action: "create", entity: "qip_item", entityId: String(rows[0].id), actor: "user", detail: parsed.data.goal });
  res.status(201).json(item);
});

router.patch("/qip/:id", async (req, res): Promise<void> => {
  const params = UpdateQipItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateQipItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.qualityArea !== undefined) updateFields.quality_area = parsed.data.qualityArea;
  if (parsed.data.element !== undefined) updateFields.element = parsed.data.element;
  if (parsed.data.goal !== undefined) updateFields.goal = parsed.data.goal;
  if (parsed.data.strategies !== undefined) updateFields.strategies = parsed.data.strategies;
  if (parsed.data.progress !== undefined) updateFields.progress = parsed.data.progress;
  if (parsed.data.evidenceNotes !== undefined) updateFields.evidence_notes = parsed.data.evidenceNotes;
  if (parsed.data.targetDate !== undefined) updateFields.target_date = parsed.data.targetDate ? String(parsed.data.targetDate) : null;

  const { data: rows, error } = await supabase.from("qip_items").update(updateFields).eq("id", params.data.id).select();
  if (error || !rows?.length) { res.status(404).json({ error: "QIP item not found" }); return; }
  await logAction({ action: "update", entity: "qip_item", entityId: String(params.data.id), actor: "user" });
  res.json(toCamel(rows[0] as Record<string, unknown>));
});

router.get("/qip/summary", async (req, res): Promise<void> => {
  const { data: rows, error } = await supabase.from("qip_items").select("quality_area, progress");
  if (error) { res.status(500).json({ error: error.message }); return; }

  const areaMap = new Map<string, { achieved: number; inProgress: number; notStarted: number }>();
  for (const qa of NQS_AREAS) areaMap.set(qa, { achieved: 0, inProgress: 0, notStarted: 0 });

  for (const item of rows ?? []) {
    const entry = areaMap.get(item.quality_area as string) ?? { achieved: 0, inProgress: 0, notStarted: 0 };
    if (item.progress === "achieved") entry.achieved++;
    else if (item.progress === "in_progress") entry.inProgress++;
    else entry.notStarted++;
    areaMap.set(item.quality_area as string, entry);
  }

  res.json(
    Array.from(areaMap.entries()).map(([qualityArea, counts]) => {
      const total = counts.achieved + counts.inProgress + counts.notStarted;
      return {
        qualityArea,
        total,
        achieved: counts.achieved,
        inProgress: counts.inProgress,
        notStarted: counts.notStarted,
        coveragePercent: total > 0 ? Math.round((counts.achieved / total) * 100) : 0,
      };
    })
  );
});

export default router;
