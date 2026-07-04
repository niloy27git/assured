import { Router, type IRouter } from "express";
import { db, obligationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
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
  let rows = await db.select().from(obligationsTable);

  if (params.success) {
    if (params.data.status) rows = rows.filter((r) => r.status === params.data.status);
    if (params.data.area) rows = rows.filter((r) => r.qualityArea === params.data.area);
  }

  res.json(rows);
});

router.post("/obligations", async (req, res): Promise<void> => {
  const parsed = CreateObligationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [ob] = await db.insert(obligationsTable).values(parsed.data).returning();
  await logAction({ action: "create", entity: "obligation", entityId: String(ob.id), actor: "user", detail: ob.title });
  res.status(201).json(ob);
});

router.get("/obligations/:id", async (req, res): Promise<void> => {
  const params = GetObligationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [ob] = await db.select().from(obligationsTable).where(eq(obligationsTable.id, params.data.id));
  if (!ob) { res.status(404).json({ error: "Obligation not found" }); return; }
  res.json(ob);
});

router.patch("/obligations/:id", async (req, res): Promise<void> => {
  const params = UpdateObligationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateObligationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [ob] = await db.update(obligationsTable).set(parsed.data).where(eq(obligationsTable.id, params.data.id)).returning();
  if (!ob) { res.status(404).json({ error: "Obligation not found" }); return; }
  await logAction({ action: "update", entity: "obligation", entityId: String(ob.id), actor: "user" });
  res.json(ob);
});

export default router;
