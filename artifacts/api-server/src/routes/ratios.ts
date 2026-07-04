import { Router, type IRouter } from "express";
import { db, ratioSnapshotsTable, educatorQualificationsTable } from "@workspace/db";
import { and, eq, gte, lte, desc } from "drizzle-orm";
import { logAction } from "../lib/audit";
import {
  CreateRatioSnapshotBody,
  ListRatioSnapshotsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Compute actual ratio string from numbers
function computeRatio(educators: number, children: number): string {
  if (educators === 0) return "0:0";
  return `1:${Math.ceil(children / educators)}`;
}

function checkCompliance(required: string, educators: number, children: number): { compliant: boolean; breach: string | null } {
  const parts = required.split(":");
  const maxRatio = parseInt(parts[1] ?? "10", 10);
  const actualMax = educators === 0 ? 999 : Math.ceil(children / educators);
  if (actualMax > maxRatio) {
    return { compliant: false, breach: `Ratio ${actualMax}:1 exceeds required 1:${maxRatio}` };
  }
  return { compliant: true, breach: null };
}

router.get("/ratios/current", async (req, res): Promise<void> => {
  // Get the most recent snapshot per room
  const snapshots = await db.select().from(ratioSnapshotsTable).orderBy(desc(ratioSnapshotsTable.timestamp));
  const roomMap = new Map<string, typeof ratioSnapshotsTable.$inferSelect>();
  for (const s of snapshots) {
    if (!roomMap.has(s.roomId)) roomMap.set(s.roomId, s);
  }

  res.json(
    Array.from(roomMap.values()).map((s) => ({
      roomId: s.roomId,
      roomName: s.roomName,
      ageGroup: s.ageGroup,
      childrenPresent: s.childrenPresent,
      educatorsPresent: s.educatorsPresent,
      requiredRatio: s.requiredRatio,
      actualRatio: s.actualRatio,
      compliant: s.compliant,
      breach: s.breach,
      checkedAt: s.timestamp,
    }))
  );
});

router.get("/ratios/snapshots", async (req, res): Promise<void> => {
  const params = ListRatioSnapshotsQueryParams.safeParse(req.query);
  const conditions = [];
  if (params.success) {
    if (params.data.roomId) conditions.push(eq(ratioSnapshotsTable.roomId, params.data.roomId));
    if (params.data.from) conditions.push(gte(ratioSnapshotsTable.timestamp, new Date(params.data.from)));
    if (params.data.to) conditions.push(lte(ratioSnapshotsTable.timestamp, new Date(params.data.to)));
  }
  const rows = conditions.length
    ? await db.select().from(ratioSnapshotsTable).where(and(...conditions)).orderBy(desc(ratioSnapshotsTable.timestamp)).limit(100)
    : await db.select().from(ratioSnapshotsTable).orderBy(desc(ratioSnapshotsTable.timestamp)).limit(100);
  res.json(rows);
});

router.post("/ratios/snapshots", async (req, res): Promise<void> => {
  const parsed = CreateRatioSnapshotBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { compliant, breach } = checkCompliance(parsed.data.requiredRatio, parsed.data.educatorsPresent, parsed.data.childrenPresent);
  const actualRatio = computeRatio(parsed.data.educatorsPresent, parsed.data.childrenPresent);
  const [snap] = await db.insert(ratioSnapshotsTable).values({ ...parsed.data, actualRatio, compliant, breach }).returning();
  await logAction({ action: "snapshot", entity: "ratio", entityId: snap.roomId, actor: "system", detail: `${snap.roomName} ${compliant ? "compliant" : "breach: " + breach}` });
  res.status(201).json(snap);
});

router.get("/ratios/qualifications", async (req, res): Promise<void> => {
  const rows = await db.select().from(educatorQualificationsTable);
  res.json(rows);
});

export default router;
