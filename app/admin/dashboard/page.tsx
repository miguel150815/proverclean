'use client';

import { useEffect, useState } from 'react';
import type { Service, ServiceRequest } from '@/lib/types';
import { STATUS_LABELS } from '@/lib/types';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalServices: 0,
    activeServices: 0,
    totalReqs: 0,
    pendingReqs: 0,
  });
  const [recentReqs, setRecentReqs] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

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
            totalServices: svcs.length,
            activeServices: svcs.filter(s => s.is_active).length,
            totalReqs: reqs.length,
            pendingReqs: reqs.filter(r => r.status === 'pending').length,
          });
          setRecentReqs(reqs.slice(0, 5));
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return (
    <div>
      <div className="dash-grid">
        <div className="dash-card">
          <div className="dash-card-icon blue">🧹</div>
          <div>
            <div className="dash-card-num">{loading ? '...' : stats.totalServices}</div>
            <div className="dash-card-label">Servicios totales</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon green">✅</div>
          <div>
            <div className="dash-card-num">{loading ? '...' : stats.activeServices}</div>
            <div className="dash-card-label">Servicios activos</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon orange">📋</div>
          <div>
            <div className="dash-card-num">{loading ? '...' : stats.totalReqs}</div>
            <div className="dash-card-label">Solicitudes totales</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon purple">⏳</div>
          <div>
            <div className="dash-card-num">{loading ? '...' : stats.pendingReqs}</div>
            <div className="dash-card-label">Pendientes</div>
          </div>
        </div>
      </div>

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
