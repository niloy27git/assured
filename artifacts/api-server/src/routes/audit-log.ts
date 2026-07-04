import { Router, type IRouter } from "express";
import { db, auditLogTable } from "@workspace/db";
import { and, eq, gte, lte, desc } from "drizzle-orm";
import { ListAuditLogQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/audit-log", async (req, res): Promise<void> => {
  const params = ListAuditLogQueryParams.safeParse(req.query);
  const conditions = [];

  if (params.success) {
    if (params.data.entity) conditions.push(eq(auditLogTable.entity, params.data.entity));
    if (params.data.actor) conditions.push(eq(auditLogTable.actor, params.data.actor));
    if (params.data.from) conditions.push(gte(auditLogTable.timestamp, new Date(params.data.from)));
    if (params.data.to) conditions.push(lte(auditLogTable.timestamp, new Date(params.data.to)));
  }

  const limit = (params.success && params.data.limit) ? params.data.limit : 50;

  const rows = conditions.length
    ? await db.select().from(auditLogTable).where(and(...conditions)).orderBy(desc(auditLogTable.timestamp)).limit(limit)
    : await db.select().from(auditLogTable).orderBy(desc(auditLogTable.timestamp)).limit(limit);

  res.json(rows);
});

export default router;
