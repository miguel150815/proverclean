'use client';

import { useEffect, useState } from 'react';
import type { Invoice, ServiceRequest } from '@/lib/types';
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_COLORS } from '@/lib/types';
import InvoiceForm from '@/components/admin/InvoiceForm';
import InvoiceDetail from '@/components/admin/InvoiceDetail';
import ExchangeRatePanel from '@/components/admin/ExchangeRatePanel';

type View = 'list' | 'new' | 'detail';

export default function FinanzasPage() {
  const [view,     setView]     = useState<View>('list');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [loading,  setLoading]  = useState(true);

  // Solicitud Confirmada desde la que se está generando una factura
  const [prefillReq, setPrefillReq] = useState<ServiceRequest | null>(null);

  // Todas las facturas (sin filtros) para saber qué solicitudes ya están facturadas
  const [invoicedRequestIds, setInvoicedRequestIds] = useState<Set<number>>(new Set());
  const [confirmedRequests, setConfirmedRequests] = useState<ServiceRequest[]>([]);

  // Filters (historial de facturas)
  const [filterStatus, setFilterStatus] = useState('');
  const [filterFrom,   setFilterFrom]   = useState('');
  const [filterTo,     setFilterTo]     = useState('');
  const [filterClient, setFilterClient] = useState('');

  // Buscador de servicios confirmados pendientes de facturación
  const [pendingSearch, setPendingSearch] = useState('');

  async function fetchInvoices() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStatus) params.set('status', filterStatus);
    if (filterFrom)   params.set('from',   filterFrom);
    if (filterTo)     params.set('to',     filterTo);
    if (filterClient) params.set('client', filterClient);

    try {
      const res  = await fetch(`/api/invoices?${params.toString()}`);
      const data = await res.json();
      if (data.success) setInvoices(data.invoices);
    } finally {
      setLoading(false);
    }
  }

  // Todas las facturas sin filtros → mapear qué solicitudes ya tienen factura activa
  async function fetchInvoiceLinks() {
    try {
      const res = await fetch('/api/invoices');
      const data = await res.json();
      if (data.success) {
        setInvoicedRequestIds(new Set(
          (data.invoices as Invoice[])
            .filter((i) => i.status !== 'cancelled' && i.request_id)
            .map((i) => i.request_id as number)
        ));
      }
    } catch {/* silent */}
  }

  // Solicitudes de servicio: solo se muestran en Finanzas las Confirmadas
  async function fetchRequests() {
    try {
      const res = await fetch('/api/requests');
      const data = await res.json();
      if (data.success) setConfirmedRequests(data.requests ?? []);
    } catch {/* silent */}
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      // Los tres en paralelo: el tiempo de carga es el del más lento, no la suma
      fetchInvoices();
      fetchInvoiceLinks();
      fetchRequests();
    }, 0);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function refetchAll() {
    fetchInvoices();
    fetchInvoiceLinks();
    fetchRequests();
  }

  async function openDetail(id: number) {
    const res  = await fetch(`/api/invoices?id=${id}`);
    const data = await res.json();
    if (data.success) {
      setSelected(data.invoice);
      setView('detail');
    }
  }

  function handleInvoiceCreated(id: number) {
    setPrefillReq(null);
    refetchAll();
    openDetail(id);
  }

  async function handleDeleteInvoice(id: number) {
    const inv = invoices.find((i) => i.id === id);
    const ok = confirm(
      buildDeleteConfirmMsg(inv?.request_id)
    );
    if (!ok) return;
    try {
      const res = await fetch(`/api/invoices?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        alert(data.message ?? 'Factura eliminada.');
        setSelected(null);
        setView('list');
        refetchAll();
      } else {
        alert(data.error ?? 'Error al eliminar la factura.');
      }
    } catch {
      alert('Error de conexión al eliminar la factura.');
    }
  }

  function buildDeleteConfirmMsg(requestId?: number | null) {
    return `¿Eliminar esta factura definitivamente?${
      requestId ? `\n\nLa solicitud #${requestId} asociada volverá a estado "Confirmado" si estaba Completada, para poder facturarla de nuevo.` : ''
    }`;
  }

  // Solicitudes Confirmadas sin factura generada aún
  const pendingInvoicing = confirmedRequests.filter(
    (r) => r.status === 'confirmed' && !invoicedRequestIds.has(r.id)
  );

  const pendingFiltered = pendingInvoicing.filter((r) => {
    const q = pendingSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.service_name?.toLowerCase().includes(q) ||
      (r.description ?? '').toLowerCase().includes(q) ||
      r.client_name.toLowerCase().includes(q) ||
      (r.client_email ?? '').toLowerCase().includes(q) ||
      (r.address ?? '').toLowerCase().includes(q)
    );
  });

  function openPrefilledInvoice(req: ServiceRequest) {
    setPrefillReq(req);
    setView('new');
  }

  const totalUsd = invoices.reduce((s, i) => s + i.total_usd, 0);
  const totalBs  = invoices.reduce((s, i) => s + i.total_bs, 0);

  if (view === 'new') {
    const r = prefillReq;
    return (
      <div>
        <button className="btn btn-outline" style={{ marginBottom: 20 }} onClick={() => { setPrefillReq(null); setView('list'); }}>
          ← Volver al listado
        </button>
        <InvoiceForm
          defaultRequestId={r?.id}
          defaultClientId={r?.client_id ?? null}
          defaultClientName={r?.client_name ?? ''}
          defaultClientEmail={r?.client_email ?? ''}
          defaultClientPhone={r?.client_phone ?? ''}
          defaultClientAddress={[r?.address, r?.municipality].filter(Boolean).join(', ')}
          defaultServiceName={r?.service_name ?? ''}
          defaultServiceDescription={r?.description ?? null}
          onCreated={handleInvoiceCreated}
          onCancel={() => { setPrefillReq(null); setView('list'); }}
        />
      </div>
    );
  }

  if (view === 'detail' && selected) {
    return (
      <InvoiceDetail
        invoice={selected}
        onClose={() => { setSelected(null); setView('list'); }}
        onDelete={() => handleDeleteInvoice(selected.id)}
      />
    );
  }

  return (
    <div>
      {/* Exchange Rate Panel */}
      <ExchangeRatePanel />

      {/* ── Servicios Confirmados pendientes de facturación ── */}
      <div className="table-card" style={{ marginTop: 24 }}>
        <div className="table-card-header">
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>Servicios Confirmados — Por Facturar</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-sub)', marginTop: 2 }}>
              Haz clic en la descripción de un servicio para generar su factura con los datos pre-cargados.
            </p>
          </div>
          <input
            type="text"
            className="table-search"
            placeholder="Buscar servicio, cliente, dirección..."
            value={pendingSearch}
            onChange={(e) => setPendingSearch(e.target.value)}
            style={{ minWidth: 260 }}
          />
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Servicio (clic para facturar)</th>
                <th>Cliente</th>
                <th>Fecha Pref.</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {pendingFiltered.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-sub)' }}>
                    {confirmedRequests.length === 0
                      ? 'No hay servicios confirmados.'
                      : 'No hay servicios confirmados pendientes de facturación.'}
                  </td>
                </tr>
              ) : (
                pendingFiltered.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <button
                        onClick={() => openPrefilledInvoice(r)}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer' }}
                        title="Generar factura para este servicio"
                      >
                        <div style={{ fontWeight: 600, color: 'var(--blue-light)' }}>
                          {r.service_name || 'Sin especificar'}
                        </div>
                        {(r.description || r.address) && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-sub)', maxWidth: 360, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {r.description || r.address}
                          </div>
                        )}
                      </button>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.client_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)' }}>{r.client_email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{new Date(r.preferred_date).toLocaleDateString('es-VE')}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)' }}>{r.preferred_time || 'Sin hora'}</div>
                    </td>
                    <td>
                      <span className="status-badge" style={{ background: '#3b82f622', color: '#3b82f6' }}>Confirmado</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Header historial */}
      <div className="table-card-header" style={{ marginTop: 28, padding: '20px 0' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>Historial de Facturas</h2>
        <button className="btn btn-primary" onClick={() => { setPrefillReq(null); setView('new'); }}>
          <span className="material-icons" style={{ fontSize: '1rem' }}>add</span>
          Nueva Factura
        </button>
      </div>

      {/* Summary Cards */}
      <div className="dash-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 24 }}>
        <div className="dash-card">
          <div className="dash-card-icon blue"><span className="material-icons">receipt_long</span></div>
          <div>
            <div className="dash-card-num">{loading ? '...' : invoices.length}</div>
            <div className="dash-card-label">Facturas emitidas</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon green"><span className="material-icons">payments</span></div>
          <div>
            <div className="dash-card-num">
              {loading ? '...' : `$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            </div>
            <div className="dash-card-label">Total en USD</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon orange"><span className="material-icons">currency_exchange</span></div>
          <div>
            <div className="dash-card-num" style={{ fontSize: '1.3rem' }}>
              {loading ? '...' : `Bs. ${totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2 })}`}
            </div>
            <div className="dash-card-label">Total en Bolívares</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="table-card">
        <div className="inv-filters">
          <select
            className="status-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Todos los estados</option>
            {(['draft', 'issued', 'paid', 'cancelled'] as const).map((s) => (
              <option key={s} value={s}>{INVOICE_STATUS_LABELS[s]}</option>
            ))}
          </select>
          <input
            className="table-search"
            type="text"
            placeholder="Buscar cliente..."
            value={filterClient}
            onChange={(e) => setFilterClient(e.target.value)}
          />
          <input
            className="form-input"
            type="date"
            style={{ maxWidth: 160 }}
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
            title="Desde"
          />
          <input
            className="form-input"
            type="date"
            style={{ maxWidth: 160 }}
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
            title="Hasta"
          />
          <button className="btn btn-outline btn-sm" onClick={fetchInvoices}>
            <span className="material-icons" style={{ fontSize: '1rem' }}>search</span>
            Filtrar
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => {
            setFilterStatus(''); setFilterFrom(''); setFilterTo(''); setFilterClient('');
          }}>
            Limpiar
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>N° Factura</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Total USD</th>
                <th>Total Bs.</th>
                <th>Tasa BCV</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24 }}>Cargando...</td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-sub)' }}>No hay facturas registradas.</td></tr>
              ) : (
                invoices.map((inv) => {
                  const statusColor = INVOICE_STATUS_COLORS[inv.status];
                  return (
                    <tr key={inv.id}>
                      <td><code style={{ fontSize: '0.82rem', color: 'var(--blue-light)' }}>{inv.invoice_number}</code></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{inv.client_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)' }}>{inv.client_email}</div>
                      </td>
                      <td>{new Date(inv.issued_at).toLocaleDateString('es-VE')}</td>
                      <td style={{ fontWeight: 600 }}>${inv.total_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                      <td style={{ color: 'var(--green)', fontWeight: 600 }}>
                        Bs. {inv.total_bs.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-sub)' }}>
                        {inv.exchange_rate.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                      </td>
                      <td>
                        <span className="status-badge" style={{ background: `${statusColor}22`, color: statusColor }}>
                          {INVOICE_STATUS_LABELS[inv.status]}
                        </span>
                      </td>
                      <td>
                        <div className="action-btns">
                          <button
                            className="btn-icon view"
                            title="Ver detalle"
                            onClick={() => openDetail(inv.id)}
                          >
                            <span className="material-icons" style={{ fontSize: '1rem' }}>visibility</span>
                          </button>
                          <button
                            className="btn-icon del"
                            title="Eliminar factura"
                            onClick={() => handleDeleteInvoice(inv.id)}
                          >
                            <span className="material-icons" style={{ fontSize: '1rem' }}>delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
