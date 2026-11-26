'use client';

import { useEffect, useState } from 'react';
import type { Service, ServiceRequest } from '@/lib/types';
import { STATUS_LABELS } from '@/lib/types';

interface AnalyticsData {
  users: { total: number; today: number; monthly: number };
  sales: {
    total_usd: number;
    total_bs: number;
    invoice_count: number;
    monthly_summary: Array<{ month: string; usd: number; bs: number; count: number }>;
  };
}

function MonthlyChart({ data }: { data: AnalyticsData['sales']['monthly_summary'] }) {
  if (!data.length) return <p style={{ color: 'var(--text-sub)', fontSize: '0.85rem', padding: '16px 0' }}>Sin datos de ventas aún.</p>;

  const maxUsd = Math.max(...data.map((d) => d.usd), 1);

  return (
    <div className="monthly-chart">
      {data.map((d) => {
        const [year, month] = d.month.split('-');
        const monthName = new Date(Number(year), Number(month) - 1).toLocaleString('es-VE', { month: 'short' });
        const pct = Math.max((d.usd / maxUsd) * 100, 2);
        return (
          <div key={d.month} className="chart-bar-col">
            <div className="chart-bar-value">${d.usd.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
            <div className="chart-bar-wrap">
              <div className="chart-bar" style={{ height: `${pct}%` }} title={`$${d.usd.toFixed(2)}`} />
            </div>
            <div className="chart-bar-label">{monthName}</div>
            <div className="chart-bar-count">{d.count} fact.</div>
          </div>
        );
      })}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalServices: 0,
    activeServices: 0,
    totalReqs: 0,
    pendingReqs: 0,
  });
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [recentReqs, setRecentReqs] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [resSvc, resReq] = await Promise.all([
          fetch('/api/services'),
          fetch('/api/requests'),
        ]);
        const dataSvc = await resSvc.json();
        const dataReq = await resReq.json();

        if (dataSvc.success && dataReq.success) {
          const svcs = dataSvc.services as Service[];
          const reqs = dataReq.requests as ServiceRequest[];
          setStats({
            totalServices:  svcs.length,
            activeServices: svcs.filter((s) => s.is_active).length,
            totalReqs:      reqs.length,
            pendingReqs:    reqs.filter((r) => r.status === 'pending').length,
          });
          setRecentReqs(reqs.slice(0, 5));
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    async function fetchAnalytics() {
      try {
        const res  = await fetch('/api/analytics');
        const data = await res.json();
        if (data.success) setAnalytics(data.data);
      } catch {
        // analytics are optional, don't block the page
      } finally {
        setAnalyticsLoading(false);
      }
    }

    fetchData();
    fetchAnalytics();
  }, []);

  const n = (v: number) => loading ? '...' : v;
  const an = analyticsLoading ? '...' : null;

  return (
    <div>
      {/* Row 1 — Service & Request KPIs */}
      <div className="dash-grid">
        <div className="dash-card">
          <div className="dash-card-icon blue"><span className="material-icons">cleaning_services</span></div>
          <div>
            <div className="dash-card-num">{n(stats.totalServices)}</div>
            <div className="dash-card-label">Servicios totales</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon green"><span className="material-icons">task_alt</span></div>
          <div>
            <div className="dash-card-num">{n(stats.activeServices)}</div>
            <div className="dash-card-label">Servicios activos</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon orange"><span className="material-icons">assignment</span></div>
          <div>
            <div className="dash-card-num">{n(stats.totalReqs)}</div>
            <div className="dash-card-label">Solicitudes totales</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon purple"><span className="material-icons">hourglass_top</span></div>
          <div>
            <div className="dash-card-num">{n(stats.pendingReqs)}</div>
            <div className="dash-card-label">Pendientes</div>
          </div>
        </div>
      </div>

      {/* Row 2 — User & Financial KPIs */}
      <div className="dash-grid" style={{ marginTop: 0 }}>
        <div className="dash-card">
          <div className="dash-card-icon" style={{ background: 'linear-gradient(135deg,#0891b2,#06b6d4)' }}><span className="material-icons">groups</span></div>
          <div>
            <div className="dash-card-num">
              {analyticsLoading ? '...' : (analytics?.users.total ?? 0)}
            </div>
            <div className="dash-card-label">Usuarios registrados</div>
            {analytics && (
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Hoy: {analytics.users.today} · Este mes: {analytics.users.monthly}
              </div>
            )}
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon" style={{ background: 'linear-gradient(135deg,#059669,#10b981)' }}><span className="material-icons">payments</span></div>
          <div>
            <div className="dash-card-num" style={{ fontSize: '1.4rem' }}>
              {an ?? (analytics ? `$${analytics.sales.total_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '$0.00')}
            </div>
            <div className="dash-card-label">Ventas totales (USD)</div>
          </div>
        </div>
        <div className="dash-card" style={{ gridColumn: 'span 2' }}>
          <div className="dash-card-icon" style={{ background: 'linear-gradient(135deg,#b45309,#f59e0b)' }}><span className="material-icons">currency_exchange</span></div>
          <div>
            <div className="dash-card-num" style={{ fontSize: '1.3rem' }}>
              {an ?? (analytics
                ? `Bs. ${analytics.sales.total_bs.toLocaleString('es-VE', { minimumFractionDigits: 2 })}`
                : 'Bs. 0,00')}
            </div>
            <div className="dash-card-label">Ventas totales (Bolívares)</div>
            {analytics && (
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                {analytics.sales.invoice_count} facturas en total
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3 — Monthly sales chart */}
      <div className="table-card" style={{ marginBottom: 28 }}>
        <div className="table-card-header">
          <h3>Ingresos Mensuales (últimos 6 meses)</h3>
          <a href="/admin/finanzas" className="btn btn-sm btn-outline">Ver Finanzas →</a>
        </div>
        <div style={{ padding: '20px 24px' }}>
          {analyticsLoading ? (
            <div style={{ color: 'var(--text-sub)', padding: '16px 0' }}>Cargando gráfico...</div>
          ) : (
            <MonthlyChart data={analytics?.sales.monthly_summary ?? []} />
          )}
        </div>
      </div>

      {/* Row 4 — Recent requests table */}
      <div className="table-card">
        <div className="table-card-header">
          <h3>Solicitudes Recientes</h3>
          <a href="/admin/solicitudes" className="btn btn-sm btn-outline">Ver todas →</a>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Fecha</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px' }}>Cargando...</td></tr>
              ) : recentReqs.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px' }}>No hay solicitudes recientes.</td></tr>
              ) : (
                recentReqs.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{req.client_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)' }}>{req.client_phone}</div>
                    </td>
                    <td>{req.service_name}</td>
                    <td>{new Date(req.preferred_date).toLocaleDateString()}</td>
                    <td>
                      <span className={`status-badge status-${req.status}`}>
                        {STATUS_LABELS[req.status]}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
