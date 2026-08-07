import { Router, type IRouter } from "express";
import { supabase } from "../lib/supabase";
import { mapToCamel } from "../lib/camel";
import { ListAuditLogQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/audit-log", async (req, res): Promise<void> => {
  const params = ListAuditLogQueryParams.safeParse(req.query);
  const limit = (params.success && params.data.limit) ? params.data.limit : 50;

  let query = supabase
    .from("audit_log")
    .select("*")
    .order("timestamp", { ascending: false })
    .limit(limit);

  if (params.success) {
    if (params.data.entity) query = query.eq("entity", params.data.entity);
    if (params.data.actor) query = query.eq("actor", params.data.actor);
    if (params.data.from) query = query.gte("timestamp", params.data.from);
    if (params.data.to) query = query.lte("timestamp", params.data.to);
  }

  const { data, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }

  // Map entity_id → entityId, actor_role → actorRole
  res.json(
    (data ?? []).map((e) => ({
      id: e.id,
      action: e.action,
      entity: e.entity,
      entityId: e.entity_id,
      actor: e.actor,
      actorRole: e.actor_role,
      detail: e.detail,
      timestamp: e.timestamp,
    }))
  );
});

export default router;
