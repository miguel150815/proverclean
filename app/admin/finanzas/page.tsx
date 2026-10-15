'use client';

import { useEffect, useState } from 'react';
import type { Invoice } from '@/lib/types';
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

  // Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [filterFrom,   setFilterFrom]   = useState('');
  const [filterTo,     setFilterTo]     = useState('');
  const [filterClient, setFilterClient] = useState('');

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

  useEffect(() => { fetchInvoices(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function openDetail(id: number) {
    const res  = await fetch(`/api/invoices?id=${id}`);
    const data = await res.json();
    if (data.success) {
      setSelected(data.invoice);
      setView('detail');
    }
  }

  function handleInvoiceCreated(id: number) {
    fetchInvoices();
    openDetail(id);
  }

  const totalUsd = invoices.reduce((s, i) => s + i.total_usd, 0);
  const totalBs  = invoices.reduce((s, i) => s + i.total_bs, 0);

  if (view === 'new') {
    return (
      <div>
        <button className="btn btn-outline" style={{ marginBottom: 20 }} onClick={() => setView('list')}>
          ← Volver al listado
        </button>
        <InvoiceForm
          onCreated={handleInvoiceCreated}
          onCancel={() => setView('list')}
        />
      </div>
    );
  }

  if (view === 'detail' && selected) {
    return (
      <InvoiceDetail
        invoice={selected}
        onClose={() => { setSelected(null); setView('list'); }}
      />
    );
  }

  return (
    <div>
      {/* Exchange Rate Panel */}
      <ExchangeRatePanel />

      {/* Header */}
      <div className="table-card-header" style={{ marginTop: 28, padding: '20px 0' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>Historial de Facturas</h2>
        <button className="btn btn-primary" onClick={() => setView('new')}>
          <span className="material-icons" style={{ fontSize: '1rem' }}>add</span>
          Nueva Factura
        </button>
      </div>

      {/* Summary Cards */}
      <div className="dash-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 24 }}>
        <div className="dash-card">
          <div className="dash-card-icon blue">🧾</div>
          <div>
            <div className="dash-card-num">{loading ? '...' : invoices.length}</div>
            <div className="dash-card-label">Facturas emitidas</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon green">💵</div>
          <div>
            <div className="dash-card-num">
              {loading ? '...' : `$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            </div>
            <div className="dash-card-label">Total en USD</div>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-icon orange">🇻🇪</div>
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
