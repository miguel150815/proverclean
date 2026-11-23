import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { logAdminAction } from '@/lib/audit';
import { STATUS_LABELS, type RequestStatus } from '@/lib/types';
import {
  validateEmail,
  validateName,
  validateVenezuelanPhone,
} from '@/lib/validation';

function getSession(request: NextRequest) {
  const cookie = request.cookies.get('pc_session')?.value;
  if (!cookie) return null;
  try {
    return JSON.parse(Buffer.from(cookie, 'base64').toString());
  } catch {
    return null;
  }
}

const VALID_STATUSES: RequestStatus[] = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];

function statusLabel(value: string | null | undefined): string {
  if (!value) return '—';
  return STATUS_LABELS[value as RequestStatus] ?? value;
}

// ─── GET ─────────────────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Debes iniciar sesión.' }, { status: 401 });
  }
  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');

  if (id) {
    const { data, error } = await supabase
      .from('service_requests')
      .select('*, services(name)')
      .eq('id', id)
      .single();
    if (error || !data) {
      return NextResponse.json({ success: false, error: 'Solicitud no encontrada.' }, { status: 404 });
    }
    if (session.role !== 'admin' && data.client_id !== session.id) {
      return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
    }
    return NextResponse.json({ success: true, request: data });
  }

  if (session.role === 'admin') {
    const { data, error } = await supabase
      .from('service_requests')
      .select('*, services(name)')
      .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ success: false, error: 'Error al obtener solicitudes.' }, { status: 500 });
    return NextResponse.json({ success: true, requests: data });
  }

  if (session.role === 'client') {
    const { data, error } = await supabase
      .from('service_requests')
      .select('*, services(name)')
      .eq('client_id', session.id)
      .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ success: false, error: 'Error al obtener solicitudes.' }, { status: 500 });
    return NextResponse.json({ success: true, requests: data });
  }

  return NextResponse.json({ success: false, error: 'No autorizado.' }, { status: 403 });
}

// ─── POST: Create ─────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  const supabase = createServiceClient();
  const session = getSession(request);
  const body = await request.json();

  const {
    client_name, client_email, client_phone,
    service_id, address, municipality,
    preferred_date, preferred_time, description,
  } = body;

  if (!client_name || !client_email || !address || !preferred_date) {
    return NextResponse.json({ success: false, error: 'Faltan campos requeridos.' }, { status: 400 });
  }

  // ── Validación de datos ────────────────────────────────────────────────────
  const nameCheck = validateName(client_name, { required: true });
  if (!nameCheck.valid) {
    return NextResponse.json({ success: false, error: nameCheck.error }, { status: 400 });
  }
  const emailCheck = validateEmail(client_email, { required: true });
  if (!emailCheck.valid) {
    return NextResponse.json({ success: false, error: emailCheck.error }, { status: 400 });
  }
  const phoneCheck = validateVenezuelanPhone(client_phone ?? '');
  if (!phoneCheck.valid) {
    return NextResponse.json({ success: false, error: phoneCheck.error }, { status: 400 });
  }

  // `service_id` es opcional para permitir solicitar sin seleccionar un servicio
  // (por ejemplo desde el formulario público).
  let resolvedServiceName: string | null = null;
  if (service_id !== null && service_id !== undefined && service_id !== '') {
    const { data: svc } = await supabase
      .from('services')
      .select('name')
      .eq('id', Number(service_id))
      .single();

    if (!svc) {
      return NextResponse.json({ success: false, error: 'Servicio no válido.' }, { status: 400 });
    }
    resolvedServiceName = svc.name;
  }

  const { data, error } = await supabase
    .from('service_requests')
    .insert({
      client_id: session?.id ?? null,
      client_name,
      client_email,
      client_phone: phoneCheck.value ?? null,
      service_id: service_id ? Number(service_id) : null,
      service_name: resolvedServiceName ?? body.service_name ?? 'Sin especificar',
      address, municipality, preferred_date, preferred_time, description,
      status: 'pending',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: 'Error al crear solicitud.' }, { status: 500 });
  }

  if (session?.role === 'admin') {
    await logAdminAction(request, {
      actor: session,
      action: 'create',
      entity: 'request',
      entityId: data.id,
      description: `Creó la solicitud #${data.id} para ${data.client_name}.`,
      metadata: {
        service_name: data.service_name,
        status: data.status,
      },
    });
  }

  return NextResponse.json({ success: true, message: 'Solicitud enviada correctamente.', id: data.id }, { status: 201 });
}

// ─── PUT: Update status/notes (admin) ─────────────────────────────────────────
export async function PUT(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Solo el administrador puede actualizar solicitudes.' }, { status: 403 });
  }
  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, error: 'ID requerido.' }, { status: 400 });
  }

  const body = await request.json();
  const { status, admin_notes } = body;

  if (status && !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ success: false, error: 'Estado no válido.' }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from('service_requests')
    .select('id, client_name, status, admin_notes')
    .eq('id', id)
    .maybeSingle();

  const { data, error } = await supabase
    .from('service_requests')
    .update({ status, admin_notes })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: 'Error al actualizar.' }, { status: 500 });
  }

  const statusChanged = Boolean(existing?.status && data.status && existing.status !== data.status);
  const notesChanged = (existing?.admin_notes ?? '') !== (data.admin_notes ?? '');
  const details = [`Actualizó la solicitud #${id} de ${data.client_name}.`];

  if (statusChanged) {
    details.push(`Estado: ${statusLabel(existing?.status)} → ${statusLabel(data.status)}.`);
  }
  if (notesChanged) {
    details.push('Actualizó las notas internas.');
  }

  await logAdminAction(request, {
    actor: session,
    action: 'update',
    entity: 'request',
    entityId: id,
    description: details.join(' '),
    metadata: {
      antes: {
        status: existing?.status ?? null,
        admin_notes: existing?.admin_notes ?? null,
      },
      despues: {
        status: data.status ?? null,
        admin_notes: data.admin_notes ?? null,
      },
    },
  });

  return NextResponse.json({ success: true, message: 'Solicitud actualizada.', request: data });
}

// ─── DELETE: Cancel/Delete ────────────────────────────────────────────────────
export async function DELETE(request: NextRequest) {
  const session = getSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Debes iniciar sesión.' }, { status: 401 });
  }
  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, error: 'ID requerido.' }, { status: 400 });
  }

  const { data: req, error: fetchErr } = await supabase
    .from('service_requests')
    .select('client_id, client_name, status, service_name')
    .eq('id', id)
    .single();

  if (fetchErr || !req) {
    return NextResponse.json({ success: false, error: 'Solicitud no encontrada.' }, { status: 404 });
  }

  if (session.role === 'admin') {
    await supabase.from('service_requests').delete().eq('id', id);

    await logAdminAction(request, {
      actor: session,
      action: 'delete',
      entity: 'request',
      entityId: id,
      description: `Eliminó la solicitud #${id} de ${req.client_name}.`,
      metadata: {
        client_name: req.client_name,
        service_name: req.service_name,
        status: req.status,
      },
    });

    return NextResponse.json({ success: true, message: 'Solicitud eliminada.' });
  }

  if (req.client_id !== session.id) {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }

  await supabase.from('service_requests').update({ status: 'cancelled' }).eq('id', id);
  return NextResponse.json({ success: true, message: 'Solicitud cancelada.' });
}
