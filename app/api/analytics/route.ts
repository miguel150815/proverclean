import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

function getSession(request: NextRequest) {
  const cookie = request.cookies.get('pc_session')?.value;
  if (!cookie) return null;
  try {
    return JSON.parse(Buffer.from(cookie, 'base64').toString());
  } catch {
    return null;
  }
}

// ─── GET: KPIs for admin dashboard ───────────────────────────────────────────
export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (session?.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Acceso denegado.' }, { status: 403 });
  }

  const supabase = createServiceClient();
  const now = new Date();
  const startOfDay   = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  // Run all queries in parallel
  const [usersRes, usersMonthRes, usersTodayRes, invoicesRes] = await Promise.all([
    // Total registered users
    supabase.from('users').select('id', { count: 'exact', head: true }),
    // Users registered this month
    supabase.from('users').select('id', { count: 'exact', head: true }).gte('created_at', startOfMonth),
    // Users registered today
    supabase.from('users').select('id', { count: 'exact', head: true }).gte('created_at', startOfDay),
    // All invoices for sales totals
    supabase
      .from('invoices')
      .select('total_usd, total_bs, issued_at, status')
      .neq('status', 'cancelled'),
  ]);

  const invoices = invoicesRes.data ?? [];

  // Sales totals
  const totalSalesUsd = invoices.reduce((s, inv) => s + (inv.total_usd ?? 0), 0);
  const totalSalesBs  = invoices.reduce((s, inv) => s + (inv.total_bs  ?? 0), 0);

  // Monthly breakdown (last 6 months)
  const monthlyMap: Record<string, { usd: number; bs: number; count: number }> = {};
  invoices.forEach((inv) => {
    const d = new Date(inv.issued_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!monthlyMap[key]) monthlyMap[key] = { usd: 0, bs: 0, count: 0 };
    monthlyMap[key].usd   += inv.total_usd ?? 0;
    monthlyMap[key].bs    += inv.total_bs  ?? 0;
    monthlyMap[key].count += 1;
  });

  // Sort and take last 6 months
  const monthlySummary = Object.entries(monthlyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, vals]) => ({ month, ...vals }));

  return NextResponse.json({
    success: true,
    data: {
      users: {
        total:   usersRes.count      ?? 0,
        today:   usersTodayRes.count ?? 0,
        monthly: usersMonthRes.count ?? 0,
      },
      sales: {
        total_usd:       parseFloat(totalSalesUsd.toFixed(2)),
        total_bs:        parseFloat(totalSalesBs.toFixed(2)),
        invoice_count:   invoices.length,
        monthly_summary: monthlySummary,
      },
    },
  });
}
