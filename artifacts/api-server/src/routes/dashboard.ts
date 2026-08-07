import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const [
    { data: obligations },
    { data: incidents },
    { data: approvals },
    { data: policies },
    { data: records },
  ] = await Promise.all([
    supabase.from("obligations").select("owning_agent, status"),
    supabase.from("incidents").select("status"),
    supabase.from("approval_requests").select("id").eq("status", "pending"),
    supabase.from("policies").select("status"),
    supabase.from("record_items").select("status"),
  ]);

  const ratioObligations = (obligations ?? []).filter((o) => o.owning_agent === "ratios");
  const incidentOpen = (incidents ?? []).filter((i) => i.status === "open" || i.status === "overdue");
  const recordsMissing = (records ?? []).filter((r) => r.status === "missing" || r.status === "expired");

  const ratioBreached = ratioObligations.filter((o) => o.status === "breached").length;
  const ratioAtRisk = ratioObligations.filter((o) => o.status === "at_risk").length;
  const ratiosPosture = ratioBreached > 0 ? "red" : ratioAtRisk > 0 ? "amber" : "green";

  const policySuperseded = (policies ?? []).filter((p) => p.status === "superseded").length;
  const policyReviewDue = (policies ?? []).filter((p) => p.status === "review_due").length;
  const policiesPosture = policySuperseded > 0 ? "red" : policyReviewDue > 0 ? "amber" : "green";

  const incidentOverdue = incidentOpen.filter((i) => i.status === "overdue").length;
  const incidentsPosture = incidentOverdue > 0 ? "red" : incidentOpen.length > 0 ? "amber" : "green";

  const recordsMissingCount = recordsMissing.length;
  const recordsExpiring = (records ?? []).filter((r) => r.status === "expiring").length;
  const recordsPosture = recordsMissingCount > 0 ? "red" : recordsExpiring > 0 ? "amber" : "green";

  const postures = [ratiosPosture, policiesPosture, incidentsPosture, recordsPosture];
  const overallPosture = postures.includes("red") ? "red" : postures.includes("amber") ? "amber" : "green";

  res.json({
    overallPosture,
    ratios: {
      posture: ratiosPosture,
      summary: ratioBreached > 0 ? `${ratioBreached} breach(es) detected` : ratioAtRisk > 0 ? `${ratioAtRisk} at risk` : "All ratios compliant",
      count: ratioObligations.length,
    },
    policies: {
      posture: policiesPosture,
      summary: policySuperseded > 0 ? `${policySuperseded} superseded` : policyReviewDue > 0 ? `${policyReviewDue} review(s) due` : "All policies current",
      count: (policies ?? []).length,
    },
    incidents: {
      posture: incidentsPosture,
      summary: incidentOverdue > 0 ? `${incidentOverdue} overdue notification(s)` : incidentOpen.length > 0 ? `${incidentOpen.length} open` : "No open incidents",
      count: incidentOpen.length,
    },
    records: {
      posture: recordsPosture,
      summary: recordsMissingCount > 0 ? `${recordsMissingCount} missing record(s)` : recordsExpiring > 0 ? `${recordsExpiring} expiring soon` : "All records complete",
      count: (records ?? []).length,
    },
    pendingApprovals: (approvals ?? []).length,
    openIncidents: incidentOpen.length,
    expiringItems: recordsExpiring,
  });
});

router.get("/dashboard/obligations-by-area", async (req, res): Promise<void> => {
  const { data: obligations, error } = await supabase.from("obligations").select("quality_area, status");
  if (error) { res.status(500).json({ error: error.message }); return; }

  const areas: Record<string, { compliant: number; atRisk: number; breached: number }> = {};
  for (const ob of obligations ?? []) {
    const area = ob.quality_area ?? "General";
    if (!areas[area]) areas[area] = { compliant: 0, atRisk: 0, breached: 0 };
    if (ob.status === "compliant") areas[area].compliant++;
    else if (ob.status === "at_risk") areas[area].atRisk++;
    else if (ob.status === "breached") areas[area].breached++;
  }

  res.json(
    Object.entries(areas).map(([area, counts]) => ({
      area,
      compliant: counts.compliant,
      atRisk: counts.atRisk,
      breached: counts.breached,
    }))
  );
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const { data: entries, error } = await supabase
    .from("audit_log")
    .select("*")
    .order("timestamp", { ascending: false })
    .limit(20);
  if (error) { res.status(500).json({ error: error.message }); return; }

  res.json(
    (entries ?? []).map((e) => ({
      id: e.id,
      action: e.action,
      entity: e.entity,
      entityId: e.entity_id,
      actor: e.actor,
      timestamp: e.timestamp,
      detail: e.detail,
    }))
  );
});

export default router;
