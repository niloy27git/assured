import { Router, type IRouter } from "express";
import { db, recordItemsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logAction } from "../lib/audit";
import {
  CreateRecordItemBody,
  UpdateRecordItemBody,
  UpdateRecordItemParams,
  ListRecordItemsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const CATEGORIES = ["enrolment", "wwcc", "staff", "medical", "attendance"] as const;
type Category = typeof CATEGORIES[number];

function computePosture(complete: number, total: number, missing: number): "green" | "amber" | "red" {
  if (missing > 0) return "red";
  if (total > 0 && complete < total) return "amber";
  return "green";
}

router.get("/records/readiness", async (req, res): Promise<void> => {
  const rows = await db.select().from(recordItemsTable);

  const categories = CATEGORIES.map((cat) => {
    const items = rows.filter((r) => r.category === cat);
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

  const totalItems = rows.length;
  const completeItems = rows.filter((r) => r.status === "complete").length;
  const overallScore = totalItems > 0 ? (completeItems / totalItems) * 100 : 100;
  const missingAny = rows.some((r) => r.status === "missing" || r.status === "expired");
  const expiringAny = rows.some((r) => r.status === "expiring");
  const overallPosture: "green" | "amber" | "red" = missingAny ? "red" : expiringAny ? "amber" : "green";

  res.json({ overallScore, overallPosture, categories });
});

router.get("/records/items", async (req, res): Promise<void> => {
  const params = ListRecordItemsQueryParams.safeParse(req.query);
  let rows = await db.select().from(recordItemsTable);
  if (params.success) {
    if (params.data.category) rows = rows.filter((r) => r.category === params.data.category);
    if (params.data.status) rows = rows.filter((r) => r.status === params.data.status);
  }
  res.json(rows);
});

router.post("/records/items", async (req, res): Promise<void> => {
  const parsed = CreateRecordItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const insertData = {
    ...parsed.data,
    expiryDate: parsed.data.expiryDate ? String(parsed.data.expiryDate) : undefined,
  };
  const [item] = await db.insert(recordItemsTable).values(insertData).returning();
  await logAction({ action: "create", entity: "record_item", entityId: String(item.id), actor: "user", detail: item.subject });
  res.status(201).json(item);
});

router.patch("/records/items/:id", async (req, res): Promise<void> => {
  const params = UpdateRecordItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateRecordItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData = {
    ...parsed.data,
    expiryDate: parsed.data.expiryDate ? String(parsed.data.expiryDate) : undefined,
  };
  const [item] = await db.update(recordItemsTable).set(updateData).where(eq(recordItemsTable.id, params.data.id)).returning();
  if (!item) { res.status(404).json({ error: "Record item not found" }); return; }
  await logAction({ action: "update", entity: "record_item", entityId: String(item.id), actor: "user" });
  res.json(item);
});

export default router;
