import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { logAdminAction } from '@/lib/audit';
import {
  validateEmail,
  validateName,
  validatePassword,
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

export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('users')
    .select('id, name, email, phone, role, created_at')
    .eq('role', 'admin')
    .order('id', { ascending: true });

  if (error) {
    return NextResponse.json({ success: false, error: 'Error al obtener administradores.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, admins: data });
}

export async function POST(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const name = (body?.name ?? '').trim();
  const email = (body?.email ?? '').trim().toLowerCase();
  const password = body?.password ?? '';
  const phone = (body?.phone ?? '').trim();

  if (!name || !email || !password) {
    return NextResponse.json({ success: false, error: 'Nombre, email y contraseña son requeridos.' }, { status: 400 });
  }
  const nameCheck = validateName(name, { required: true });
  if (!nameCheck.valid) {
    return NextResponse.json({ success: false, error: nameCheck.error }, { status: 400 });
  }
  const emailCheck = validateEmail(email, { required: true });
  if (!emailCheck.valid) {
    return NextResponse.json({ success: false, error: emailCheck.error }, { status: 400 });
  }
  const phoneCheck = validateVenezuelanPhone(phone);
  if (!phoneCheck.valid) {
    return NextResponse.json({ success: false, error: phoneCheck.error }, { status: 400 });
  }
  const passwordCheck = validatePassword(password);
  if (!passwordCheck.valid) {
    return NextResponse.json({ success: false, error: passwordCheck.error }, { status: 400 });
  }

  const { hashPassword } = await import('@/lib/auth-utils');
  const password_hash = await hashPassword(password);

  const supabase = createServiceClient();
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .single();

  if (existing) {
    return NextResponse.json({ success: false, error: 'Este email ya está registrado.' }, { status: 409 });
  }

  const { data, error } = await supabase
    .from('users')
    .insert({ name, email, phone: phoneCheck.value ?? null, role: 'admin', password: password_hash })
    .select('id, name, email, phone, role, created_at')
    .single();

  if (error || !data) {
    return NextResponse.json({ success: false, error: 'Error al crear administrador.' }, { status: 500 });
  }

  await logAdminAction(request, {
    actor: session,
    action: 'create',
    entity: 'admin',
    entityId: data.id,
    description: `Creó el administrador "${data.name}" (${data.email}).`,
    metadata: {
      name: data.name,
      email: data.email,
      phone: data.phone,
    },
  });

  return NextResponse.json({ success: true, admin: data }, { status: 201 });
}

