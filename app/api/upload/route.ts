import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { mkdir, writeFile } from 'fs/promises';

function getSession(request: NextRequest) {
  const cookie = request.cookies.get('pc_session')?.value;
  if (!cookie) return null;
  try {
    return JSON.parse(Buffer.from(cookie, 'base64').toString());
  } catch {
    return null;
  }
}

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get('file') as File | null;

  if (!file) {
    return NextResponse.json({ success: false, error: 'No se proporcionó ningún archivo.' }, { status: 400 });
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ success: false, error: 'Tipo de archivo no permitido.' }, { status: 400 });
  }

  const extFromName = file.name.split('.').pop()?.toLowerCase();
  const extFromMime =
    file.type === 'image/jpeg'
      ? 'jpg'
      : file.type === 'image/png'
        ? 'png'
        : file.type === 'image/webp'
          ? 'webp'
          : file.type === 'image/gif'
            ? 'gif'
            : undefined;
  const ext = extFromMime ?? extFromName ?? 'jpg';
  const fileName = `service_${Date.now()}_${Math.floor(Math.random() * 100000)}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const outDir = path.join(process.cwd(), 'public', 'services');
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, fileName);

  try {
    await writeFile(outPath, buffer);
  } catch {
    return NextResponse.json({ success: false, error: 'Error al guardar imagen.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, url: `/services/${fileName}` });
}
