import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import {
  validateEmail,
  validateName,
  validatePassword,
  validateVenezuelanPhone,
} from '@/lib/validation';

const serviceClient = () => createServiceClient();

// ─── GET: session info ────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  const action = request.nextUrl.searchParams.get('action');

  if (action === 'me') {
    const supabase = serviceClient();
    const sessionCookie = request.cookies.get('pc_session')?.value;
    if (!sessionCookie) {
      return NextResponse.json({ success: false, user: null });
    }
    try {
      const session = JSON.parse(
        Buffer.from(sessionCookie, 'base64').toString()
      );
      const { data: user, error } = await supabase
        .from('users')
        .select('id, name, email, role, phone')
        .eq('id', session.id)
        .single();
      if (error || !user) {
        return NextResponse.json({ success: false, user: null });
      }
      return NextResponse.json({ success: true, user });
    } catch {
      return NextResponse.json({ success: false, user: null });
    }
  }

  return NextResponse.json({ success: false, error: 'Acción no válida.' }, { status: 400 });
}

// ─── POST: login / register / logout ─────────────────────────────────────────
export async function POST(request: NextRequest) {
  const action = request.nextUrl.searchParams.get('action');
  const supabase = serviceClient();

  // ── LOGOUT ──
  if (action === 'logout') {
    const response = NextResponse.json({ success: true });
    response.cookies.delete('pc_session');
    return response;
  }

  // ── LOGIN ──
  if (action === 'login') {
    const body = await request.json();
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email y contraseña requeridos.' },
        { status: 400 }
      );
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, name, email, role, phone, password')
      .eq('email', email)
      .single();

    if (error || !user) {
      return NextResponse.json(
        { success: false, error: 'Credenciales incorrectas.' },
        { status: 401 }
      );
    }

    // Compare password using bcrypt stored in DB
    const { verifyPassword } = await import('@/lib/auth-utils');
    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json(
        { success: false, error: 'Credenciales incorrectas.' },
        { status: 401 }
      );
    }

    const sessionData = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    const sessionToken = Buffer.from(JSON.stringify(sessionData)).toString('base64');

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
    response.cookies.set('pc_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });
    return response;
  }

  // ── REGISTER ──
  if (action === 'register') {
    const body = await request.json();
    const name = (body.name ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    const phone = (body.phone ?? '').trim();

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'Nombre, email y contraseña son requeridos.' },
        { status: 400 }
      );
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

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) {
      return NextResponse.json(
        { success: false, error: 'Este email ya está registrado.' },
        { status: 409 }
      );
    }

    const { hashPassword } = await import('@/lib/auth-utils');
    const password_hash = await hashPassword(password);

    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({ name, email, password: password_hash, role: 'client', phone: phoneCheck.value ?? null })
      .select('id, name, email, role')
      .single();

    if (insertError || !newUser) {
      return NextResponse.json(
        { success: false, error: 'Error al crear la cuenta.' },
        { status: 500 }
      );
    }

    const sessionData = { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role };
    const sessionToken = Buffer.from(JSON.stringify(sessionData)).toString('base64');

    const response = NextResponse.json({ success: true, user: newUser }, { status: 201 });
    response.cookies.set('pc_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });
    return response;
  }

  return NextResponse.json({ success: false, error: 'Acción no válida.' }, { status: 400 });
}
