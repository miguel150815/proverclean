import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { logAdminAction } from '@/lib/audit';
import { INVOICE_STATUS_LABELS, type InvoiceItem, type InvoiceStatus } from '@/lib/types';
import { IVA_RATE } from '@/lib/constants';
import {
  validateEmail,
  validateName,
  validateNumeric,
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

const VALID_STATUSES: InvoiceStatus[] = ['draft', 'issued', 'paid', 'cancelled'];

function invoiceStatusLabel(value: string | null | undefined): string {
  if (!value) return '—';
  return INVOICE_STATUS_LABELS[value as InvoiceStatus] ?? value;
}

// ─── GET: Listar facturas o una por ID ────────────────────────────────────────
export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'No autenticado.' }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { searchParams } = request.nextUrl;
  const id = searchParams.get('id');

  // Single invoice
  if (id) {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return NextResponse.json({ success: false, error: 'Factura no encontrada.' }, { status: 404 });
    }
    if (session.role !== 'admin' && data.client_id !== session.id) {
      return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
    }
    return NextResponse.json({ success: true, invoice: data });
  }

  // List (admin sees all, client sees own)
  let query = supabase
    .from('invoices')
    .select('*')
    .order('issued_at', { ascending: false });

  if (session.role !== 'admin') {
    query = query.eq('client_id', session.id);
  }

  // Optional filters (admin only)
  if (session.role === 'admin') {
    const status = searchParams.get('status') as InvoiceStatus | null;
    const from   = searchParams.get('from');
    const to     = searchParams.get('to');
    const client = searchParams.get('client');

    if (status && VALID_STATUSES.includes(status)) query = query.eq('status', status);
    if (from) query = query.gte('issued_at', from);
    if (to)   query = query.lte('issued_at', to + 'T23:59:59Z');
    if (client) query = query.ilike('client_name', `%${client}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ success: false, error: 'Error al obtener facturas.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, invoices: data ?? [] });
}

// ─── POST: Crear nueva factura ────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Solo el administrador puede crear facturas.' }, { status: 403 });
  }

  const supabase = createServiceClient();
  const body = await request.json();

  const {
    request_id, client_id, client_name, client_email,
    client_phone, client_address, items, notes, status,
  } = body as {
    request_id?: number;
    client_id?: number;
    client_name: string;
    client_email: string;
    client_phone?: string;
    client_address?: string;
    items: InvoiceItem[];
    /** Ignorado: el IVA es fijo (16%). */
    tax_rate?: number;
    notes?: string;
    status?: InvoiceStatus;
  };

  if (!client_name || !client_email || !items?.length) {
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

  // Cada ítem debe tener cantidad entera y precio numérico positivo.
  for (const [index, item] of items.entries()) {
    const label = `Ítem ${index + 1}`;

    if (!item?.name || !String(item.name).trim()) {
      return NextResponse.json(
        { success: false, error: `${label}: falta la descripción.` },
        { status: 400 }
      );
    }

    const qtyCheck = validateNumeric(item.qty, {
      required: true, integer: true, min: 1, label: `${label} — cantidad`,
    });
    if (!qtyCheck.valid) {
      return NextResponse.json({ success: false, error: qtyCheck.error }, { status: 400 });
    }

    const priceCheck = validateNumeric(item.unit_price_usd, {
      required: true, min: 0.01, label: `${label} — precio`,
    });
    if (!priceCheck.valid) {
      return NextResponse.json({ success: false, error: priceCheck.error }, { status: 400 });
    }
  }

  // Si la factura viene de una solicitud de servicio, resolver el client_id
  // de la cuenta registrada y evitar duplicados para esa solicitud.
  let resolvedClientId: number | null = client_id ?? null;
  if (request_id) {
    const { data: linkedReq, error: reqErr } = await supabase
      .from('service_requests')
      .select('id, client_id')
      .eq('id', request_id)
      .single();

    if (reqErr || !linkedReq) {
      return NextResponse.json({ success: false, error: 'La solicitud asociada no existe.' }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from('invoices')
      .select('id, invoice_number, status')
      .eq('request_id', request_id)
      .neq('status', 'cancelled')
      .maybeSingle();

    if (existing) {
      return NextResponse.json({
        success: false,
        error: `La solicitud #${request_id} ya tiene la factura ${existing.invoice_number}. Elimínala antes de generar una nueva.`,
      }, { status: 409 });
    }

    if (!resolvedClientId) resolvedClientId = linkedReq.client_id ?? null;
  }


  // Fetch current exchange rate
  const { data: rateRow, error: rateErr } = await supabase
    .from('exchange_rates')
    .select('rate_usd_bs')
    .order('updated_at', { ascending: false })
    .limit(1)
    .single();

  if (rateErr || !rateRow) {
    return NextResponse.json({ success: false, error: 'No hay tasa de cambio configurada.' }, { status: 500 });
  }

  // El IVA es fijo en Venezuela (16%); cualquier valor enviado se ignora.
  const effectiveTaxRate = IVA_RATE;

  // Calculate totals
  const subtotal_usd  = items.reduce((s, i) => s + (i.total_usd ?? i.unit_price_usd * i.qty), 0);
  const tax_amount_usd = parseFloat((subtotal_usd * effectiveTaxRate).toFixed(2));
  const total_usd      = parseFloat((subtotal_usd + tax_amount_usd).toFixed(2));
  const exchange_rate  = rateRow.rate_usd_bs;
  const total_bs       = parseFloat((total_usd * exchange_rate).toFixed(2));

  const { data, error } = await supabase
    .from('invoices')
    .insert({
      invoice_number: '', // will be replaced by trigger
      request_id: request_id ?? null,
      client_id: resolvedClientId,
      client_name,
      client_email,
      client_phone: phoneCheck.value ?? null,
      client_address: client_address ?? null,
      items,
      subtotal_usd,
      tax_rate: effectiveTaxRate,
      tax_amount_usd,
      total_usd,
      exchange_rate,
      total_bs,
      status: status ?? 'issued',
      notes: notes ?? null,
      created_by: session.id,
    })
    .select()
    .single();

  if (error) {
    console.error('Invoice creation error:', error);
    return NextResponse.json({ success: false, error: 'Error al crear la factura.' }, { status: 500 });
  }

  await logAdminAction(request, {
    actor: session,
    action: 'create',
    entity: 'invoice',
    entityId: data.id,
    description: `Creó la factura ${data.invoice_number} para ${data.client_name} por $${Number(data.total_usd).toFixed(2)}.`,
    metadata: {
      invoice_number: data.invoice_number,
      client_name: data.client_name,
      request_id: data.request_id,
      status: data.status,
      total_usd: data.total_usd,
      total_bs: data.total_bs,
    },
  });

  return NextResponse.json({ success: true, message: 'Factura creada correctamente.', invoice: data }, { status: 201 });
}

// ─── PUT: Actualizar estado de factura (admin) ────────────────────────────────
export async function PUT(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Solo el administrador puede actualizar facturas.' }, { status: 403 });
  }

  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, error: 'ID requerido.' }, { status: 400 });
  }

  const body = await request.json();
  const { status, notes } = body;

  if (status && !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ success: false, error: 'Estado no válido.' }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from('invoices')
    .select('id, invoice_number, client_name, status, notes')
    .eq('id', id)
    .maybeSingle();

  const { data, error } = await supabase
    .from('invoices')
    .update({ status, notes })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: 'Error al actualizar la factura.' }, { status: 500 });
  }

  const statusChanged = Boolean(existing?.status && data.status && existing.status !== data.status);
  const notesChanged = (existing?.notes ?? '') !== (data.notes ?? '');
  const details = [`Actualizó la factura ${data.invoice_number} de ${data.client_name}.`];

  if (statusChanged) {
    details.push(`Estado: ${invoiceStatusLabel(existing?.status)} → ${invoiceStatusLabel(data.status)}.`);
  }
  if (notesChanged) {
    details.push('Actualizó las notas.');
  }

  await logAdminAction(request, {
    actor: session,
    action: 'update',
    entity: 'invoice',
    entityId: id,
    description: details.join(' '),
    metadata: {
      antes: {
        status: existing?.status ?? null,
        notes: existing?.notes ?? null,
      },
      despues: {
        status: data.status ?? null,
        notes: data.notes ?? null,
      },
    },
  });

  return NextResponse.json({ success: true, invoice: data });
}

// ─── DELETE: Eliminar factura (admin) ─────────────────────────────────────────
export async function DELETE(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Solo el administrador puede eliminar facturas.' }, { status: 403 });
  }

  const supabase = createServiceClient();
  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, error: 'ID requerido.' }, { status: 400 });
  }

  const { data: invoice, error: fetchErr } = await supabase
    .from('invoices')
    .select('id, invoice_number, request_id')
    .eq('id', id)
    .single();

  if (fetchErr || !invoice) {
    return NextResponse.json({ success: false, error: 'Factura no encontrada.' }, { status: 404 });
  }

  const { error: delErr } = await supabase
    .from('invoices')
    .delete()
    .eq('id', id);

  if (delErr) {
    return NextResponse.json({ success: false, error: 'Error al eliminar la factura.' }, { status: 500 });
  }

  // Revertir el estado de la solicitud asociada si es necesario:
  // al eliminarse la factura, un servicio "Completado" vuelve a "Confirmado"
  // para que vuelva a aparecer como pendiente de facturación.
  let reverted = false;
  if (invoice.request_id) {
    const { data: linkedReq } = await supabase
      .from('service_requests')
      .select('id, status')
      .eq('id', invoice.request_id)
      .single();

    if (linkedReq?.status === 'completed') {
      const { error: updErr } = await supabase
        .from('service_requests')
        .update({ status: 'confirmed' })
        .eq('id', invoice.request_id);
      reverted = !updErr;
    }
  }

  await logAdminAction(request, {
    actor: session,
    action: 'delete',
    entity: 'invoice',
    entityId: id,
    description: `Eliminó la factura ${invoice.invoice_number}${invoice.request_id ? ` (solicitud #${invoice.request_id})` : ''}.`,
    metadata: {
      invoice_number: invoice.invoice_number,
      request_id: invoice.request_id,
      reverted,
    },
  });

  return NextResponse.json({
    success: true,
    message: reverted
      ? `Factura ${invoice.invoice_number} eliminada. La solicitud #${invoice.request_id} volvió a estado "Confirmado".`
      : `Factura ${invoice.invoice_number} eliminada correctamente.`,
    reverted,
  });
}
