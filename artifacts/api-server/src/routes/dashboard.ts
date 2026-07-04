import { Router, type IRouter } from "express";
import { db, obligationsTable, incidentsTable, approvalRequestsTable, policiesTable, recordItemsTable, auditLogTable } from "@workspace/db";
import { eq, and, sql, desc, not } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const [obligations, incidents, approvals, policies, records] = await Promise.all([
    db.select().from(obligationsTable),
    db.select().from(incidentsTable),
    db.select({ count: sql<number>`count(*)` }).from(approvalRequestsTable).where(eq(approvalRequestsTable.status, "pending")),
    db.select().from(policiesTable),
    db.select().from(recordItemsTable),
  ]);

  const ratioObligations = obligations.filter((o) => o.owningAgent === "ratios");
  const policyObligations = policies;
  const incidentOpen = incidents.filter((i) => i.status === "open" || i.status === "overdue");
  const recordsMissing = records.filter((r) => r.status === "missing" || r.status === "expired");

  const ratioBreached = ratioObligations.filter((o) => o.status === "breached").length;
  const ratioAtRisk = ratioObligations.filter((o) => o.status === "at_risk").length;
  const ratiosPosture = ratioBreached > 0 ? "red" : ratioAtRisk > 0 ? "amber" : "green";

  const policySuperseded = policyObligations.filter((p) => p.status === "superseded").length;
  const policyReviewDue = policyObligations.filter((p) => p.status === "review_due").length;
  const policiesPosture = policySuperseded > 0 ? "red" : policyReviewDue > 0 ? "amber" : "green";

  const incidentOverdue = incidentOpen.filter((i) => i.status === "overdue").length;
  const incidentsPosture = incidentOverdue > 0 ? "red" : incidentOpen.length > 0 ? "amber" : "green";

  const recordsMissingCount = recordsMissing.length;
  const recordsExpiring = records.filter((r) => r.status === "expiring").length;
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
      count: policyObligations.length,
    },
    incidents: {
      posture: incidentsPosture,
      summary: incidentOverdue > 0 ? `${incidentOverdue} overdue notification(s)` : incidentOpen.length > 0 ? `${incidentOpen.length} open` : "No open incidents",
      count: incidentOpen.length,
    },
    records: {
      posture: recordsPosture,
      summary: recordsMissingCount > 0 ? `${recordsMissingCount} missing record(s)` : recordsExpiring > 0 ? `${recordsExpiring} expiring soon` : "All records complete",
      count: records.length,
    },
    pendingApprovals: Number(approvals[0]?.count ?? 0),
    openIncidents: incidentOpen.length,
    expiringItems: recordsExpiring,
  });
});

router.get("/dashboard/obligations-by-area", async (req, res): Promise<void> => {
  const obligations = await db.select().from(obligationsTable);
  const areas: Record<string, { compliant: number; atRisk: number; breached: number }> = {};

  for (const ob of obligations) {
    const area = ob.qualityArea ?? "General";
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
  const entries = await db
    .select()
    .from(auditLogTable)
    .orderBy(desc(auditLogTable.timestamp))
    .limit(20);

  res.json(
    entries.map((e) => ({
      id: e.id,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId,
      actor: e.actor,
      timestamp: e.timestamp,
      detail: e.detail,
    }))
  );
});

export default router;
