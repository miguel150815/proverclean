import type { NextRequest } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import type { AuditAction, AuditEntity } from '@/lib/types';

export interface AuditActor {
  id?: number | string | null;
  name?: string | null;
  email?: string | null;
}

export interface AuditEvent {
  actor: AuditActor;
  action: AuditAction;
  entity: AuditEntity;
  entityId?: number | string | null;
  description: string;
  metadata?: Record<string, unknown> | null;
}

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || null;
  }
  return request.headers.get('x-real-ip') || null;
}

/**
 * Registra una acción administrativa en `admin_audit_logs`.
 *
 * Es intencionalmente tolerante a fallos: si la migración de auditoría todavía
 * no se ha ejecutado en Supabase, la acción principal del administrador debe
 * completarse igualmente. El error se deja en el log del servidor.
 */
export async function logAdminAction(
  request: NextRequest,
  event: AuditEvent
): Promise<void> {
  try {
    const rawId = event.actor.id;
    const numericId =
      rawId !== null && rawId !== undefined && rawId !== '' && Number.isFinite(Number(rawId))
        ? Number(rawId)
        : null;

    const supabase = createServiceClient();
    const { error } = await supabase.from('admin_audit_logs').insert({
      admin_id: numericId,
      admin_name:
        (event.actor.name ?? '').trim() ||
        (event.actor.email ?? '').trim() ||
        'Administrador',
      admin_email: (event.actor.email ?? '').trim() || null,
      action: event.action,
      entity: event.entity,
      entity_id: event.entityId !== null && event.entityId !== undefined ? String(event.entityId) : null,
      description: event.description,
      metadata: event.metadata ?? {},
      ip_address: getClientIp(request),
    });

    if (error) {
      console.error('[audit] No se pudo registrar la acción:', error.message);
    }
  } catch (error) {
    console.error('[audit] Error inesperado al registrar la acción:', error);
  }
}
