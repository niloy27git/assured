import { db, auditLogTable } from "@workspace/db";

export async function logAction(params: {
  action: string;
  entity: string;
  entityId: string;
  actor?: string;
  actorRole?: string;
  detail?: string;
}) {
  await db.insert(auditLogTable).values({
    action: params.action,
    entity: params.entity,
    entityId: params.entityId,
    actor: params.actor ?? "system",
    actorRole: params.actorRole ?? null,
    detail: params.detail ?? null,
  });
}
