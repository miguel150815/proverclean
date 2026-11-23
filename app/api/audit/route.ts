import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import type { AuditAction, AuditEntity } from '@/lib/types';

function getSession(request: NextRequest) {
  const cookie = request.cookies.get('pc_session')?.value;
  if (!cookie) return null;
  try {
    return JSON.parse(Buffer.from(cookie, 'base64').toString());
  } catch {
    return null;
  }
}

const ACTIONS: AuditAction[] = ['create', 'update', 'delete', 'login', 'logout', 'login_failed'];
const ENTITIES: AuditEntity[] = ['service', 'request', 'invoice', 'admin', 'exchange_rate', 'session'];

function parseLimit(value: string | null): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return 100;
  return Math.min(Math.floor(parsed), 200);
}

function parseOffset(value: string | null): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
}

function isIsoDate(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

/** Evita que el texto de búsqueda rompa la sintaxis de filtros de PostgREST. */
function sanitizeSearch(value: string): string {
  return value.replace(/[%,()"\\]/g, ' ').trim();
}

export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }

  const supabase = createServiceClient();
  const { searchParams } = request.nextUrl;
  const limit = parseLimit(searchParams.get('limit'));
  const offset = parseOffset(searchParams.get('offset'));
  const action = searchParams.get('action');
  const entity = searchParams.get('entity');
  const adminId = searchParams.get('admin');
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const search = sanitizeSearch(searchParams.get('search') ?? '');

  let query = supabase
    .from('admin_audit_logs')
    .select('*', { count: 'exact' });

  if (action && ACTIONS.includes(action as AuditAction)) {
    query = query.eq('action', action);
  }
  if (entity && ENTITIES.includes(entity as AuditEntity)) {
    query = query.eq('entity', entity);
  }
  if (adminId && /^\d+$/.test(adminId)) {
    query = query.eq('admin_id', Number(adminId));
  }
  if (isIsoDate(from)) {
    query = query.gte('created_at', `${from}T00:00:00.000Z`);
  }
  if (isIsoDate(to)) {
    query = query.lte('created_at', `${to}T23:59:59.999Z`);
  }
  if (search) {
    query = query.or(
      [
        `description.ilike.%${search}%`,
        `admin_name.ilike.%${search}%`,
        `admin_email.ilike.%${search}%`,
        `entity_id.ilike.%${search}%`,
      ].join(',')
    );
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    const missingTable =
      error.code === '42P01' ||
      error.code === 'PGRST205' ||
      /does not exist|schema cache/i.test(error.message);

    if (missingTable) {
      return NextResponse.json(
        {
          success: false,
          setupRequired: true,
          error:
            'La tabla de auditoría todavía no existe. Ejecuta supabase_audit_schema.sql en el SQL Editor de Supabase.',
        },
        { status: 503 }
      );
    }

    console.error('[audit] Error al consultar el registro:', error);
    return NextResponse.json(
      { success: false, error: 'No se pudo consultar el registro de auditoría.' },
      { status: 500 }
    );
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const { count: todayCount } = await supabase
    .from('admin_audit_logs')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', startOfToday.toISOString());

  const logs = data ?? [];
  const uniqueAdmins = new Set(
    logs.map((log) => log.admin_id ?? log.admin_email ?? log.admin_name)
  );

  return NextResponse.json({
    success: true,
    logs,
    total: count ?? logs.length,
    today: todayCount ?? 0,
    unique_admins: uniqueAdmins.size,
    limit,
    offset,
  });
}
