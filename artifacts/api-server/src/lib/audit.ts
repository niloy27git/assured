import { supabase } from './supabase';
import { logger } from './logger';

export async function logAction(params: {
  action: string;
  entity: string;
  entityId: string;
  actor?: string;
  actorRole?: string;
  detail?: string;
}) {
  const { error } = await supabase.from('audit_log').insert({
    action: params.action,
    entity: params.entity,
    entity_id: params.entityId,
    actor: params.actor ?? 'system',
    actor_role: params.actorRole ?? null,
    detail: params.detail ?? null,
  });

  if (error) {
    logger.error({ err: error }, 'Failed to write audit log entry');
  }
}
