'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AuditAction, AuditEntity, AuditLog } from '@/lib/types';
import { AUDIT_ACTION_LABELS, AUDIT_ENTITY_LABELS } from '@/lib/types';

const ACTIONS: AuditAction[] = ['create', 'update', 'delete', 'login', 'logout', 'login_failed'];
const ENTITIES: AuditEntity[] = ['service', 'request', 'invoice', 'admin', 'exchange_rate', 'session'];

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function metadataText(log: AuditLog): string {
  const metadata = log.metadata;
  if (!metadata || typeof metadata !== 'object' || Object.keys(metadata).length === 0) {
    return '';
  }
  return JSON.stringify(metadata, null, 2);
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [setupRequired, setSetupRequired] = useState(false);

  const [total, setTotal] = useState(0);
  const [today, setToday] = useState(0);
  const [uniqueAdmins, setUniqueAdmins] = useState(0);

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const fetchLogs = useCallback(
    async (options?: { silent?: boolean }) => {
      if (options?.silent) setRefreshing(true);
      else setLoading(true);
      setError('');
      setSetupRequired(false);

      try {
        const params = new URLSearchParams({ limit: '200' });
        if (search.trim()) params.set('search', search.trim());
        if (actionFilter) params.set('action', actionFilter);
        if (entityFilter) params.set('entity', entityFilter);

        const res = await fetch(`/api/audit?${params.toString()}`, { cache: 'no-store' });
        const data = await res.json().catch(() => null);

        if (!res.ok || !data?.success) {
          setSetupRequired(Boolean(data?.setupRequired));
          setError(data?.error || 'No se pudo cargar el registro de auditoría.');
          setLogs([]);
          setTotal(0);
          setToday(0);
          setUniqueAdmins(0);
          return;
        }

        setLogs(data.logs ?? []);
        setTotal(data.total ?? 0);
        setToday(data.today ?? 0);
        setUniqueAdmins(data.unique_admins ?? 0);
      } catch {
        setError('Error de conexión al cargar el registro de auditoría.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, actionFilter, entityFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  return (
    <div>
      <div className="audit-hero">
        <div>
          <span className="section-label">Seguridad</span>
          <h2>Registro de auditoría</h2>
          <p>
            Consulta las acciones realizadas por todos los administradores: inicios de sesión,
            cambios en servicios, solicitudes, facturas, tasas y cuentas de administrador.
          </p>
        </div>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => fetchLogs({ silent: true })}
          disabled={refreshing}
        >
          <span className="material-icons" style={{ fontSize: '1rem' }}>refresh</span>
          {refreshing ? 'Actualizando...' : 'Actualizar'}
        </button>
      </div>

      <div className="audit-stats">
        <div className="audit-stat">
          <div className="audit-stat-icon blue"><span className="material-icons">assignment</span></div>
          <div>
            <div className="audit-stat-num">{loading ? '...' : total}</div>
            <div className="audit-stat-label">Eventos registrados</div>
          </div>
        </div>
        <div className="audit-stat">
          <div className="audit-stat-icon green"><span className="material-icons">calendar_month</span></div>
          <div>
            <div className="audit-stat-num">{loading ? '...' : today}</div>
            <div className="audit-stat-label">Eventos hoy</div>
          </div>
        </div>
        <div className="audit-stat">
          <div className="audit-stat-icon purple"><span className="material-icons">groups</span></div>
          <div>
            <div className="audit-stat-num">{loading ? '...' : uniqueAdmins}</div>
            <div className="audit-stat-label">Admins en esta vista</div>
          </div>
        </div>
        <div className="audit-stat">
          <div className="audit-stat-icon orange"><span className="material-icons">admin_panel_settings</span></div>
          <div>
            <div className="audit-stat-num" style={{ fontSize: '1rem', paddingTop: 6 }}>
              {loading ? '...' : logs[0] ? formatDate(logs[0].created_at) : 'Sin actividad'}
            </div>
            <div className="audit-stat-label">Última actividad</div>
          </div>
        </div>
      </div>

      {setupRequired ? (
        <div className="audit-setup">
          <div style={{ color: '#f59e0b', display: 'flex' }}><span className="material-icons">build</span></div>
          <div>
            <strong>Falta habilitar la auditoría en Supabase</strong>
            <p>
              Ejecuta el archivo <code>supabase_audit_schema.sql</code> en el SQL Editor de tu
              proyecto de Supabase. Después pulsa <strong>Actualizar</strong>.
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="alert show alert-error" style={{ marginBottom: 20 }}>{error}</div>
      ) : null}

      <div className="table-card">
        <div className="table-card-header">
          <h3>Actividad administrativa</h3>
          <div className="audit-filters">
            <input
              type="text"
              className="table-search"
              placeholder="Buscar administrador o detalle..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="form-control"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label="Filtrar por acción"
            >
              <option value="">Todas las acciones</option>
              {ACTIONS.map((action) => (
                <option key={action} value={action}>{AUDIT_ACTION_LABELS[action]}</option>
              ))}
            </select>
            <select
              className="form-control"
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              aria-label="Filtrar por módulo"
            >
              <option value="">Todos los módulos</option>
              {ENTITIES.map((entity) => (
                <option key={entity} value={entity}>{AUDIT_ENTITY_LABELS[entity]}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Administrador</th>
                <th>Acción</th>
                <th>Módulo</th>
                <th>Detalle</th>
                <th aria-label="Ver detalle" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>
                    Cargando registro de auditoría...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>
                    {setupRequired
                      ? 'La auditoría estará disponible después de ejecutar la migración.'
                      : 'No hay eventos que coincidan con los filtros.'}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="audit-date">{formatDate(log.created_at)}</div>
                    </td>
                    <td>
                      <div className="audit-admin-cell">
                        <span className="audit-avatar">
                          {(log.admin_name || 'A').charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <div className="audit-admin-name">{log.admin_name}</div>
                          <div className="audit-admin-email">{log.admin_email || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`audit-badge ${log.action}`}>
                        {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                      </span>
                    </td>
                    <td>
                      <div className="audit-entity">{AUDIT_ENTITY_LABELS[log.entity] ?? log.entity}</div>
                      {log.entity_id ? <div className="audit-entity-id">#{log.entity_id}</div> : null}
                    </td>
                    <td>
                      <div className="audit-description">{log.description}</div>
                    </td>
                    <td>
                      <button
                        className="btn-icon view"
                        title="Ver detalle del evento"
                        onClick={() => setSelected(log)}
                      >
                        <span className="material-icons">visibility</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && !setupRequired && logs.length > 0 ? (
          <div className="audit-footer-note">
            Mostrando {logs.length} de {total} eventos. Se muestran los más recientes primero.
          </div>
        ) : null}
      </div>

      {selected ? (
        <div className="form-modal-overlay open" onClick={() => setSelected(null)}>
          <div
            className="form-modal"
            style={{ maxWidth: 640 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Detalle del evento de auditoría"
          >
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="Cerrar">
              <span className="material-icons" style={{ fontSize: '1.1rem' }}>close</span>
            </button>
            <div className="form-modal-title">Detalle del evento</div>

            <dl className="audit-detail-grid">
              <dt>Fecha</dt>
              <dd>{formatDate(selected.created_at)}</dd>

              <dt>Administrador</dt>
              <dd>
                {selected.admin_name}
                {selected.admin_email ? <span className="audit-detail-muted"> · {selected.admin_email}</span> : null}
              </dd>

              <dt>Acción</dt>
              <dd>
                <span className={`audit-badge ${selected.action}`}>
                  {AUDIT_ACTION_LABELS[selected.action] ?? selected.action}
                </span>
              </dd>

              <dt>Módulo</dt>
              <dd>
                {AUDIT_ENTITY_LABELS[selected.entity] ?? selected.entity}
                {selected.entity_id ? ` #${selected.entity_id}` : ''}
              </dd>

              <dt>Descripción</dt>
              <dd>{selected.description}</dd>

              {selected.ip_address ? (
                <>
                  <dt>IP</dt>
                  <dd>{selected.ip_address}</dd>
                </>
              ) : null}
            </dl>

            {metadataText(selected) ? (
              <>
                <div className="inv-section-title" style={{ marginTop: 22 }}>Datos adicionales</div>
                <pre className="audit-metadata">{metadataText(selected)}</pre>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
