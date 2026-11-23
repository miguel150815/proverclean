import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { logAdminAction } from '@/lib/audit';
import { validateNumeric } from '@/lib/validation';

function getSession(request: NextRequest) {
  const cookie = request.cookies.get('pc_session')?.value;
  if (!cookie) return null;
  try {
    return JSON.parse(Buffer.from(cookie, 'base64').toString());
  } catch {
    return null;
  }
}

// ─── GET: Obtener la tasa BCV activa ──────────────────────────────────────────
export async function GET() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('exchange_rates')
    .select('id, rate_usd_bs, updated_at, updated_by, users(name)')
    .order('updated_at', { ascending: false })
    .limit(1)
    .single();

  if (error || !data) {
    return NextResponse.json({ success: false, error: 'No se encontró tasa de cambio.' }, { status: 404 });
  }

  // Flatten joined user name
  const rate = {
    id: data.id,
    rate_usd_bs: data.rate_usd_bs,
    updated_at: data.updated_at,
    updated_by: data.updated_by,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    admin_name: (data as any).users?.name ?? null,
  };

  return NextResponse.json({ success: true, rate });
}

// ─── PUT: Actualizar la tasa BCV (solo Admin) ─────────────────────────────────
export async function PUT(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Solo el administrador puede actualizar la tasa.' }, { status: 403 });
  }

  const body = await request.json();

  // Solo se admiten números, con un rango razonable para la tasa BCV.
  const rateCheck = validateNumeric(body.rate_usd_bs, {
    required: true,
    min: 0.01,
    max: 100000,
    label: 'La tasa de cambio',
  });
  if (!rateCheck.valid) {
    return NextResponse.json({ success: false, error: rateCheck.error }, { status: 400 });
  }
  const rate = Number(rateCheck.value);

  const supabase = createServiceClient();

  // Get the current active rate row (we always update id=1 or the first row)
  const { data: existing } = await supabase
    .from('exchange_rates')
    .select('id, rate_usd_bs')
    .order('updated_at', { ascending: false })
    .limit(1)
    .single();

  let result;
  if (existing) {
    result = await supabase
      .from('exchange_rates')
      .update({ rate_usd_bs: rate, updated_by: session.id, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .single();
  } else {
    result = await supabase
      .from('exchange_rates')
      .insert({ rate_usd_bs: rate, updated_by: session.id })
      .select()
      .single();
  }

  if (result.error) {
    return NextResponse.json({ success: false, error: 'Error al actualizar la tasa.' }, { status: 500 });
  }

  const previousRate = existing?.rate_usd_bs ?? null;
  const newRate = result.data?.rate_usd_bs ?? rate;

  await logAdminAction(request, {
    actor: session,
    action: 'update',
    entity: 'exchange_rate',
    entityId: result.data?.id ?? existing?.id ?? null,
    description:
      previousRate !== null
        ? `Actualizó la tasa BCV: ${previousRate} → ${newRate} Bs/USD.`
        : `Configuró la tasa BCV en ${newRate} Bs/USD.`,
    metadata: {
      antes: previousRate,
      despues: newRate,
    },
  });

  return NextResponse.json({ success: true, message: 'Tasa BCV actualizada.', rate: result.data });
}
