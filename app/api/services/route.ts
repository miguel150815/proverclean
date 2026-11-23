import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { logAdminAction } from '@/lib/audit';

function getSession(request: NextRequest) {
  const cookie = request.cookies.get('pc_session')?.value;
  if (!cookie) return null;
  try {
    return JSON.parse(Buffer.from(cookie, 'base64').toString());
  } catch {
    return null;
  }
}

// ─── GET ─────────────────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');
  const session = getSession(request);

  if (id) {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      return NextResponse.json({ success: false, error: 'Servicio no encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, service: data });
  }

  const isAdmin = session?.role === 'admin';
  const baseQuery = supabase.from('services').select('*');
  const query = isAdmin ? baseQuery : baseQuery.eq('is_active', true);
  const { data, error } = await query.order('id', { ascending: true });

  if (error) {
    return NextResponse.json({ success: false, error: 'Error al obtener servicios.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, services: data });
}

// ─── POST: Create ─────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }
  const supabase = createServiceClient();
  const body = await request.json();

  const { name, description, short_desc, price_range, icon, image_url, is_active } = body;
  if (!name || !description) {
    return NextResponse.json({ success: false, error: 'Nombre y descripción requeridos.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('services')
    .insert({ name, description, short_desc, price_range: price_range ?? 'Consultar', icon: icon ?? 'cleaning_services', image_url, is_active: is_active ?? true })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: 'Error al crear servicio.' }, { status: 500 });
  }

  await logAdminAction(request, {
    actor: session,
    action: 'create',
    entity: 'service',
    entityId: data.id,
    description: `Creó el servicio "${data.name}".`,
    metadata: {
      name: data.name,
      price_range: data.price_range,
      is_active: data.is_active,
    },
  });

  return NextResponse.json({ success: true, service: data }, { status: 201 });
}

// ─── PUT: Update ──────────────────────────────────────────────────────────────
export async function PUT(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }
  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, error: 'ID requerido.' }, { status: 400 });
  }

  const body = await request.json();
  const updateFields: Record<string, unknown> = {};
  if (body.name !== undefined) updateFields.name = body.name;
  if (body.description !== undefined) updateFields.description = body.description;
  if (body.short_desc !== undefined) updateFields.short_desc = body.short_desc;
  if (body.price_range !== undefined) updateFields.price_range = body.price_range;
  if (body.icon !== undefined) updateFields.icon = body.icon;
  if (body.image_url !== undefined) updateFields.image_url = body.image_url;
  if (body.is_active !== undefined) updateFields.is_active = body.is_active;

  const { data: existing } = await supabase
    .from('services')
    .select('name, description, short_desc, price_range, icon, image_url, is_active')
    .eq('id', id)
    .maybeSingle();

  const { data, error } = await supabase
    .from('services')
    .update(updateFields)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: 'Error al actualizar servicio.' }, { status: 500 });
  }

  const before = (existing ?? {}) as Record<string, unknown>;
  const after = (data ?? {}) as Record<string, unknown>;
  const changedFields = Object.keys(updateFields).filter(
    (key) => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)
  );
  const oldName = typeof before.name === 'string' ? before.name : '';
  const newName = typeof after.name === 'string' ? after.name : '';

  await logAdminAction(request, {
    actor: session,
    action: 'update',
    entity: 'service',
    entityId: data.id,
    description:
      oldName && newName && oldName !== newName
        ? `Actualizó el servicio "${oldName}" → "${newName}".`
        : `Actualizó el servicio "${newName || oldName || `#${id}`}".`,
    metadata: {
      campos: changedFields,
      antes: Object.fromEntries(changedFields.map((key) => [key, before[key] ?? null])),
      despues: Object.fromEntries(changedFields.map((key) => [key, after[key] ?? null])),
    },
  });

  return NextResponse.json({ success: true, service: data });
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
export async function DELETE(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }
  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, error: 'ID requerido.' }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from('services')
    .select('name')
    .eq('id', id)
    .maybeSingle();

  const { error } = await supabase.from('services').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ success: false, error: 'Error al eliminar servicio.' }, { status: 500 });
  }

  await logAdminAction(request, {
    actor: session,
    action: 'delete',
    entity: 'service',
    entityId: id,
    description: `Eliminó el servicio "${existing?.name ?? `#${id}`}".`,
    metadata: { name: existing?.name ?? null },
  });

  return NextResponse.json({ success: true, message: 'Servicio eliminado.' });
}
