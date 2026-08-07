import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { toCamel, mapToCamel } from "../lib/camel";
import { logAction } from "../lib/audit";
import {
  CreateRatioSnapshotBody,
  ListRatioSnapshotsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function computeRatio(educators: number, children: number): string {
  if (educators === 0) return "0:0";
  return `1:${Math.ceil(children / educators)}`;
}

function checkCompliance(
  required: string,
  educators: number,
  children: number
): { compliant: boolean; breach: string | null } {
  const parts = required.split(":");
  const maxRatio = parseInt(parts[1] ?? "10", 10);
  const actualMax = educators === 0 ? 999 : Math.ceil(children / educators);
  if (actualMax > maxRatio) {
    return { compliant: false, breach: `Ratio ${actualMax}:1 exceeds required 1:${maxRatio}` };
  }
  return { compliant: true, breach: null };
}

router.get("/ratios/current", async (req, res): Promise<void> => {
  const { data: snapshots, error } = await supabase
    .from("ratio_snapshots")
    .select("*")
    .order("timestamp", { ascending: false });
  if (error) { res.status(500).json({ error: error.message }); return; }

  const roomMap = new Map<string, Record<string, unknown>>();
  for (const s of snapshots ?? []) {
    if (!roomMap.has(s.room_id as string)) roomMap.set(s.room_id as string, s as Record<string, unknown>);
  }

  res.json(
    Array.from(roomMap.values()).map((s) => ({
      roomId: s.room_id,
      roomName: s.room_name,
      ageGroup: s.age_group,
      childrenPresent: s.children_present,
      educatorsPresent: s.educators_present,
      requiredRatio: s.required_ratio,
      actualRatio: s.actual_ratio,
      compliant: s.compliant,
      breach: s.breach,
      checkedAt: s.timestamp,
    }))
  );
});

router.get("/ratios/snapshots", async (req, res): Promise<void> => {
  const params = ListRatioSnapshotsQueryParams.safeParse(req.query);
  let query = supabase
    .from("ratio_snapshots")
    .select("*")
    .order("timestamp", { ascending: false })
    .limit(100);
  if (params.success) {
    if (params.data.roomId) query = query.eq("room_id", params.data.roomId);
    if (params.data.from) query = query.gte("timestamp", params.data.from);
    if (params.data.to) query = query.lte("timestamp", params.data.to);
  }
  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(mapToCamel((data ?? []) as Record<string, unknown>[]));
});

router.post("/ratios/snapshots", async (req, res): Promise<void> => {
  const parsed = CreateRatioSnapshotBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { compliant, breach } = checkCompliance(
    parsed.data.requiredRatio,
    parsed.data.educatorsPresent,
    parsed.data.childrenPresent
  );
  const actualRatio = computeRatio(parsed.data.educatorsPresent, parsed.data.childrenPresent);

  const { data: rows, error } = await supabase
    .from("ratio_snapshots")
    .insert({
      room_id: parsed.data.roomId,
      room_name: parsed.data.roomName,
      age_group: parsed.data.ageGroup ?? null,
      children_present: parsed.data.childrenPresent,
      educators_present: parsed.data.educatorsPresent,
      required_ratio: parsed.data.requiredRatio,
      actual_ratio: actualRatio,
      compliant,
      breach: breach ?? null,
    })
    .select();
  if (error || !rows?.length) { res.status(500).json({ error: error?.message ?? "Insert failed" }); return; }

  const snap = rows[0] as Record<string, unknown>;
  await logAction({
    action: "snapshot",
    entity: "ratio",
    entityId: snap.room_id as string,
    actor: "system",
    detail: `${snap.room_name} ${compliant ? "compliant" : "breach: " + breach}`,
  });
  res.status(201).json(toCamel(snap));
});

router.get("/ratios/qualifications", async (req, res): Promise<void> => {
  const { data, error } = await supabase.from("educator_qualifications").select("*");
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(mapToCamel((data ?? []) as Record<string, unknown>[]));
});

export default router;
