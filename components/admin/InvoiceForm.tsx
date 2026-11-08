'use client';

import { useEffect, useState } from 'react';
import type { InvoiceItem, ServiceRequest } from '@/lib/types';
import { useExchangeRate } from '@/lib/hooks/useExchangeRate';

interface Props {
  /** Pre-populate from a service request (optional) */
  defaultRequestId?: number;
  defaultClientId?: number | null;
  defaultClientName?: string;
  defaultClientEmail?: string;
  defaultClientPhone?: string;
  defaultClientAddress?: string;
  defaultServiceName?: string;
  defaultServiceDescription?: string | null;
  onCreated?: (invoiceId: number) => void;
  onCancel?: () => void;
}

const DEFAULT_TAX = 0.16;

const emptyItem = (): InvoiceItem => ({ name: '', qty: 1, unit_price_usd: 0, total_usd: 0 });

export default function InvoiceForm({
  defaultRequestId,
  defaultClientId = null,
  defaultClientName = '',
  defaultClientEmail = '',
  defaultClientPhone = '',
  defaultClientAddress = '',
  defaultServiceName = '',
  defaultServiceDescription = null,
  onCreated,
  onCancel,
}: Props) {
  const { rate, formatBs, formatUsd } = useExchangeRate();

  // ── Vinculación con una solicitud Confirmada ──────────────────────────────
  // El formulario puede abrirse ya vinculado (vía props, desde la lista de
  // Finanzas o el modal de Solicitudes) o vincularse aquí mismo con el
  // selector de servicios confirmados pendientes de facturación.
  const [linked,        setLinked]        = useState(!!defaultRequestId);
  const [linkedReqId,   setLinkedReqId]   = useState<number | null>(defaultRequestId ?? null);
  const [linkedClientId,setLinkedClientId]= useState<number | null>(defaultClientId ?? null);

  // Servicios Confirmados sin factura activa (para el selector superior)
  const [pendingReqs,  setPendingReqs]  = useState<ServiceRequest[]>([]);
  const [selectorValue, setSelectorValue] = useState(defaultRequestId ? String(defaultRequestId) : '');

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const [resReq, resInv] = await Promise.all([
          fetch('/api/requests'),
          fetch('/api/invoices'),
        ]);
        const reqData = await resReq.json();
        const invData = await resInv.json();
        if (!reqData?.success) return;
        const invoicedReqIds = new Set<number>(
          ((invData?.invoices ?? []) as { request_id: number | null; status: string }[])
            .filter((i) => i.request_id && i.status !== 'cancelled')
            .map((i) => i.request_id as number)
        );
        setPendingReqs(
          ((reqData.requests ?? []) as ServiceRequest[])
            .filter((r) => r.status === 'confirmed' && !invoicedReqIds.has(r.id))
        );
      } catch {
        // el selector es opcional; el registro manual sigue disponible
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // ── Datos del cliente (pre-cargados al vincular una solicitud) ────────────
  const [clientName,    setClientName]    = useState(defaultClientName);
  const [clientEmail,   setClientEmail]   = useState(defaultClientEmail);
  const [clientPhone,   setClientPhone]   = useState(defaultClientPhone);
  const [clientAddress, setClientAddress] = useState(defaultClientAddress);
  const [notes,         setNotes]         = useState(
    defaultServiceDescription ? `Detalles de la solicitud #${defaultRequestId}: ${defaultServiceDescription}` : ''
  );
  const [taxRate,       setTaxRate]       = useState(DEFAULT_TAX);

  const [items, setItems] = useState<InvoiceItem[]>(() => {
    if (defaultServiceName) {
      return [{
        name: defaultServiceName,
        qty: 1,
        unit_price_usd: 0,
        total_usd: 0,
      }];
    }
    return [emptyItem()];
  });

  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState<string | null>(null);

  // ── Selector: vincular / desvincular una solicitud Confirmada ─────────────
  function applyRequest(req: ServiceRequest) {
    setLinked(true);
    setLinkedReqId(req.id);
    setLinkedClientId(req.client_id ?? null);
    setSelectorValue(String(req.id));
    setClientName(req.client_name);
    setClientEmail(req.client_email);
    setClientPhone(req.client_phone ?? '');
    setClientAddress([req.address, req.municipality].filter(Boolean).join(', '));
    setItems([{ name: req.service_name || 'Servicio de limpieza', qty: 1, unit_price_usd: 0, total_usd: 0 }]);
    setNotes(req.description ? `Detalles de la solicitud #${req.id}: ${req.description}` : '');
    setError(null);
  }

  function clearLink() {
    setLinked(false);
    setLinkedReqId(null);
    setLinkedClientId(null);
    setSelectorValue('');
  }

  function handleSelectorChange(value: string) {
    if (!value) {
      clearLink();
      return;
    }
    const req = pendingReqs.find((r) => String(r.id) === value);
    if (req) applyRequest(req);
  }

  function updateItem(idx: number, field: keyof InvoiceItem, value: string | number) {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[idx] };
      if (field === 'name') item.name = value as string;
      if (field === 'qty') item.qty = Math.max(1, Number(value) || 1);
      if (field === 'unit_price_usd') item.unit_price_usd = Number(value) || 0;
      item.total_usd = parseFloat((item.qty * item.unit_price_usd).toFixed(2));
      next[idx] = item;
      return next;
    });
  }

  function addItem() {
    setItems((p) => [...p, emptyItem()]);
  }

  function removeItem(idx: number) {
    setItems((p) => (p.length > 1 ? p.filter((_, i) => i !== idx) : p));
  }

  // El sistema calcula los montos totales automáticamente antes de guardar.
  const subtotalUsd  = items.reduce((s, i) => s + i.total_usd, 0);
  const taxAmountUsd = parseFloat((subtotalUsd * taxRate).toFixed(2));
  const totalUsd     = parseFloat((subtotalUsd + taxAmountUsd).toFixed(2));
  const totalBs      = rate ? parseFloat((totalUsd * rate.rate_usd_bs).toFixed(2)) : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!clientName || !clientEmail) {
      setError('El nombre y email del cliente son obligatorios.');
      return;
    }
    if (items.some((i) => !i.name || i.unit_price_usd <= 0)) {
      setError('Todos los ítems deben tener nombre y precio mayor a 0.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_id: linkedReqId ?? null,
          client_id: linkedClientId,
          client_name: clientName,
          client_email: clientEmail,
          client_phone: clientPhone,
          client_address: clientAddress,
          items,
          tax_rate: taxRate,
          notes,
          status: 'issued',
        }),
      });
      const data = await res.json();
      if (data.success) {
        onCreated?.(data.invoice.id);
      } else {
        setError(data.error ?? 'Error al crear factura.');
      }
    } catch {
      setError('Error de conexión.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="inv-form">
      <h3 className="form-modal-title">
        {linked ? `Generar Factura — Solicitud #${linkedReqId}` : 'Nueva Factura'}
      </h3>

      {/* Rate Info Banner */}
      {rate && (
        <div className="inv-rate-banner">
          <span className="material-icons" style={{ fontSize: '1rem' }}>currency_exchange</span>
          Tasa BCV activa: <strong>1 USD = {formatBs(rate.rate_usd_bs)}</strong>
          <span className="inv-rate-date">({new Date(rate.updated_at).toLocaleDateString('es-VE')})</span>
        </div>
      )}

      {/* ── Selector: servicios Confirmados pendientes de facturación ── */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '12px 14px',
        marginBottom: 18,
      }}>
        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <span className="material-icons" style={{ fontSize: '1rem', color: 'var(--green)' }}>fact_check</span>
          Servicios Confirmados por Facturar
        </label>
        <select
          className="form-input"
          style={{ width: '100%' }}
          value={selectorValue}
          onChange={(e) => handleSelectorChange(e.target.value)}
        >
          <option value="">— Registro manual (sin solicitud) —</option>
          {pendingReqs.map((r) => (
            <option key={r.id} value={String(r.id)}>
              #{r.id} · {r.client_name} — {r.service_name || 'Sin especificar'} ({new Date(r.preferred_date).toLocaleDateString('es-VE')})
            </option>
          ))}
          {/* Solicitud ya vinculada vía props (p. ej. En Progreso desde Solicitudes) */}
          {linked && linkedReqId !== null && !pendingReqs.some((r) => String(r.id) === String(linkedReqId)) && (
            <option value={String(linkedReqId)}>
              #{linkedReqId} · {clientName} — {items[0]?.name || 'Servicio'}
            </option>
          )}
        </select>
        {linked && (
          <div style={{ fontSize: '0.74rem', color: 'var(--blue-light)', fontWeight: 600, marginTop: 6 }}>
            ✅ Datos sincronizados desde la solicitud #{linkedReqId} — ingresa solo el precio y el IVA.
          </div>
        )}
        {!linked && pendingReqs.length === 0 && (
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 6 }}>
            No hay servicios confirmados pendientes de facturación; completa el registro manual.
          </div>
        )}
      </div>

      {/* Client Info */}
      <div className="inv-section-title">
        Datos del Cliente
        {linked && <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--blue)', marginLeft: 8 }}>sincronizados desde la solicitud</span>}
      </div>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Nombre *</label>
          <input
            className="form-input"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            readOnly={linked}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Email *</label>
          <input
            className="form-input"
            type="email"
            value={clientEmail}
            onChange={(e) => setClientEmail(e.target.value)}
            readOnly={linked}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Teléfono</label>
          <input
            className="form-input"
            value={clientPhone}
            onChange={(e) => setClientPhone(e.target.value)}
            readOnly={linked}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Dirección</label>
          <input
            className="form-input"
            value={clientAddress}
            onChange={(e) => setClientAddress(e.target.value)}
            readOnly={linked}
          />
        </div>
      </div>

      {/* Items — solo el Precio se introduce manualmente */}
      <div className="inv-section-title" style={{ marginTop: 20 }}>
        Ítems de Factura
        <button type="button" className="btn btn-sm btn-outline" style={{ marginLeft: 'auto' }} onClick={addItem}>
          + Agregar ítem
        </button>
      </div>
      <div className="inv-items-list">
        {items.map((item, idx) => (
          <div key={idx} className="inv-item-row">
            <div className="form-group" style={{ flex: 2 }}>
              {idx === 0 && <label className="form-label">Descripción</label>}
              <input
                className="form-input"
                placeholder="Descripción del servicio"
                value={item.name}
                onChange={(e) => updateItem(idx, 'name', e.target.value)}
                // En modo vinculado, la fila 1 viene de la solicitud (solo lectura);
                // las filas adicionales que el admin agregue sí son editables.
                readOnly={linked && idx === 0}
                required
              />
            </div>
            {!linked && (
              <div className="form-group" style={{ flex: 0.5 }}>
                {idx === 0 && <label className="form-label">Cant.</label>}
                <input
                  className="form-input"
                  type="number" min="1" step="1"
                  value={item.qty}
                  onChange={(e) => updateItem(idx, 'qty', e.target.value)}
                />
              </div>
            )}
            <div className="form-group" style={{ flex: 1 }}>
              {idx === 0 && <label className="form-label">Precio (USD)</label>}
              <input
                className="form-input"
                type="number" min="0" step="0.01"
                placeholder="0.00"
                value={item.unit_price_usd || ''}
                onChange={(e) => updateItem(idx, 'unit_price_usd', e.target.value)}
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              {idx === 0 && <label className="form-label">Total USD</label>}
              <input className="form-input" value={formatUsd(item.total_usd)} readOnly style={{ opacity: 0.7 }} />
            </div>
            {(items.length > 1 && !(linked && idx === 0)) && (
              <button
                type="button"
                className="btn-icon del"
                title="Eliminar ítem"
                style={{ alignSelf: idx === 0 ? 'flex-end' : 'center' }}
                onClick={() => removeItem(idx)}
              >
                <span className="material-icons" style={{ fontSize: '1rem' }}>delete</span>
              </button>
            )}
          </div>
        ))}
      </div>

      {/* IVA — segundo campo manual */}
      <div className="form-group" style={{ marginTop: 8, maxWidth: 220 }}>
        <label className="form-label">IVA (%)</label>
        <input
          className="form-input"
          type="number" min="0" step="1" max="100"
          value={Math.round(taxRate * 100)}
          onChange={(e) => setTaxRate(parseFloat(e.target.value) / 100 || 0)}
        />
      </div>

      {/* Totals Summary (cálculo automático) */}
      <div className="inv-totals">
        <div className="inv-totals-row">
          <span>Subtotal</span><span>{formatUsd(subtotalUsd)}</span>
        </div>
        <div className="inv-totals-row">
          <span>IVA ({Math.round(taxRate * 100)}%)</span><span>{formatUsd(taxAmountUsd)}</span>
        </div>
        <div className="inv-totals-row total">
          <span>TOTAL USD</span><span>{formatUsd(totalUsd)}</span>
        </div>
        <div className="inv-totals-row bs">
          <span>TOTAL Bs.</span>
          <span>{rate ? formatBs(totalBs) : <em>Sin tasa</em>}</span>
        </div>
      </div>

      {/* Notes */}
      <div className="form-group" style={{ marginTop: 16 }}>
        <label className="form-label">Notas adicionales</label>
        <textarea
          className="form-input"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={linked ? 'Pre-cargadas desde la solicitud…' : 'Notas para el cliente…'}
        />
      </div>

      {error && <div className="er-alert err" style={{ marginTop: 12 }}>{error}</div>}

      <div className="action-btns" style={{ marginTop: 20 }}>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Generando...' : linked ? '✅ Generar Factura' : '✅ Guardar Factura'}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
