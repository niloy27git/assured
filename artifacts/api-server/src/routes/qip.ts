import { Router, type IRouter } from "express";
import { db, qipItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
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
  let rows = await db.select().from(qipItemsTable);
  if (params.success && params.data.qualityArea) {
    rows = rows.filter((r) => r.qualityArea === params.data.qualityArea);
  }
  res.json(rows);
});

router.post("/qip", async (req, res): Promise<void> => {
  const parsed = CreateQipItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const insertData = {
    ...parsed.data,
    targetDate: parsed.data.targetDate ? String(parsed.data.targetDate) : undefined,
  };
  const [item] = await db.insert(qipItemsTable).values(insertData).returning();
  await logAction({ action: "create", entity: "qip_item", entityId: String(item.id), actor: "user", detail: item.goal });
  res.status(201).json(item);
});

router.patch("/qip/:id", async (req, res): Promise<void> => {
  const params = UpdateQipItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateQipItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData = {
    ...parsed.data,
    targetDate: parsed.data.targetDate ? String(parsed.data.targetDate) : undefined,
  };
  const [item] = await db.update(qipItemsTable).set(updateData).where(eq(qipItemsTable.id, params.data.id)).returning();
  if (!item) { res.status(404).json({ error: "QIP item not found" }); return; }
  await logAction({ action: "update", entity: "qip_item", entityId: String(item.id), actor: "user" });
  res.json(item);
});

router.get("/qip/summary", async (req, res): Promise<void> => {
  const rows = await db.select().from(qipItemsTable);
  const areaMap = new Map<string, { achieved: number; inProgress: number; notStarted: number }>();

  for (const qa of NQS_AREAS) areaMap.set(qa, { achieved: 0, inProgress: 0, notStarted: 0 });

  for (const item of rows) {
    const entry = areaMap.get(item.qualityArea) ?? { achieved: 0, inProgress: 0, notStarted: 0 };
    if (item.progress === "achieved") entry.achieved++;
    else if (item.progress === "in_progress") entry.inProgress++;
    else entry.notStarted++;
    areaMap.set(item.qualityArea, entry);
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
