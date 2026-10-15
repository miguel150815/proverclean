'use client';

import { useState } from 'react';
import type { InvoiceItem } from '@/lib/types';
import { useExchangeRate } from '@/lib/hooks/useExchangeRate';

interface Props {
  /** Pre-populate from a service request (optional) */
  defaultRequestId?: number;
  defaultClientName?: string;
  defaultClientEmail?: string;
  defaultClientPhone?: string;
  defaultClientAddress?: string;
  defaultServiceName?: string;
  defaultServicePriceUsd?: number;
  onCreated?: (invoiceId: number) => void;
  onCancel?: () => void;
}

const DEFAULT_TAX = 0.16;

export default function InvoiceForm({
  defaultRequestId,
  defaultClientName = '',
  defaultClientEmail = '',
  defaultClientPhone = '',
  defaultClientAddress = '',
  defaultServiceName = '',
  defaultServicePriceUsd = 0,
  onCreated,
  onCancel,
}: Props) {
  const { rate, formatBs, formatUsd } = useExchangeRate();

  const [clientName,    setClientName]    = useState(defaultClientName);
  const [clientEmail,   setClientEmail]   = useState(defaultClientEmail);
  const [clientPhone,   setClientPhone]   = useState(defaultClientPhone);
  const [clientAddress, setClientAddress] = useState(defaultClientAddress);
  const [notes,         setNotes]         = useState('');
  const [taxRate,       setTaxRate]       = useState(DEFAULT_TAX);

  const [items, setItems] = useState<InvoiceItem[]>(() => {
    if (defaultServiceName && defaultServicePriceUsd > 0) {
      return [{
        name: defaultServiceName,
        qty: 1,
        unit_price_usd: defaultServicePriceUsd,
        total_usd: defaultServicePriceUsd,
      }];
    }
    return [{ name: '', qty: 1, unit_price_usd: 0, total_usd: 0 }];
  });

  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState<string | null>(null);

  function updateItem(idx: number, field: keyof InvoiceItem, value: string | number) {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[idx] };
      if (field === 'name') item.name = value as string;
      if (field === 'qty') item.qty = Number(value);
      if (field === 'unit_price_usd') item.unit_price_usd = Number(value);
      item.total_usd = parseFloat((item.qty * item.unit_price_usd).toFixed(2));
      next[idx] = item;
      return next;
    });
  }

  function addItem() {
    setItems((p) => [...p, { name: '', qty: 1, unit_price_usd: 0, total_usd: 0 }]);
  }

  function removeItem(idx: number) {
    setItems((p) => p.filter((_, i) => i !== idx));
  }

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
          request_id: defaultRequestId ?? null,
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
      <h3 className="form-modal-title">Nueva Factura</h3>

      {/* Rate Info Banner */}
      {rate && (
        <div className="inv-rate-banner">
          <span className="material-icons" style={{ fontSize: '1rem' }}>currency_exchange</span>
          Tasa BCV activa: <strong>1 USD = {formatBs(rate.rate_usd_bs)}</strong>
          <span className="inv-rate-date">({new Date(rate.updated_at).toLocaleDateString('es-VE')})</span>
        </div>
      )}

      {/* Client Info */}
      <div className="inv-section-title">Datos del Cliente</div>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Nombre *</label>
          <input className="form-input" value={clientName} onChange={(e) => setClientName(e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">Email *</label>
          <input className="form-input" type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">Teléfono</label>
          <input className="form-input" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Dirección</label>
          <input className="form-input" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} />
        </div>
      </div>

      {/* Items */}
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
                required
              />
            </div>
            <div className="form-group" style={{ flex: 0.5 }}>
              {idx === 0 && <label className="form-label">Cant.</label>}
              <input
                className="form-input"
                type="number" min="1" step="1"
                value={item.qty}
                onChange={(e) => updateItem(idx, 'qty', e.target.value)}
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              {idx === 0 && <label className="form-label">P. Unit (USD)</label>}
              <input
                className="form-input"
                type="number" min="0" step="0.01"
                value={item.unit_price_usd}
                onChange={(e) => updateItem(idx, 'unit_price_usd', e.target.value)}
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              {idx === 0 && <label className="form-label">Total USD</label>}
              <input className="form-input" value={formatUsd(item.total_usd)} readOnly style={{ opacity: 0.7 }} />
            </div>
            {items.length > 1 && (
              <button
                type="button"
                className="btn-icon del"
                title="Eliminar ítem"
                style={{ alignSelf: idx === 0 ? 'flex-end' : 'center', marginTop: idx === 0 ? 0 : 0 }}
                onClick={() => removeItem(idx)}
              >
                <span className="material-icons" style={{ fontSize: '1rem' }}>delete</span>
              </button>
            )}
          </div>
        ))}
      </div>

      {/* IVA */}
      <div className="form-group" style={{ marginTop: 8, maxWidth: 220 }}>
        <label className="form-label">IVA (%)</label>
        <input
          className="form-input"
          type="number" min="0" step="1" max="100"
          value={Math.round(taxRate * 100)}
          onChange={(e) => setTaxRate(parseFloat(e.target.value) / 100 || 0)}
        />
      </div>

      {/* Totals Summary */}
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
        <textarea className="form-input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      {error && <div className="er-alert err" style={{ marginTop: 12 }}>{error}</div>}

      <div className="action-btns" style={{ marginTop: 20 }}>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Generando...' : '✅ Generar Factura'}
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
