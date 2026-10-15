'use client';

import { useState } from 'react';
import { useExchangeRate } from '@/lib/hooks/useExchangeRate';

export default function ExchangeRatePanel() {
  const { rate, loading, error, refetch, formatBs } = useExchangeRate();
  const [editing, setEditing]   = useState(false);
  const [newRate, setNewRate]   = useState('');
  const [saving, setSaving]     = useState(false);
  const [saveMsg, setSaveMsg]   = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function startEdit() {
    setNewRate(rate ? String(rate.rate_usd_bs) : '');
    setSaveMsg(null);
    setEditing(true);
  }

  async function handleSave() {
    const val = parseFloat(newRate);
    if (isNaN(val) || val <= 0) {
      setSaveMsg({ type: 'err', text: 'Ingresa un número positivo válido.' });
      return;
    }
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/exchange-rate', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rate_usd_bs: val }),
      });
      const data = await res.json();
      if (data.success) {
        await refetch();
        setEditing(false);
        setSaveMsg({ type: 'ok', text: 'Tasa actualizada exitosamente.' });
      } else {
        setSaveMsg({ type: 'err', text: data.error ?? 'Error al guardar.' });
      }
    } catch {
      setSaveMsg({ type: 'err', text: 'Error de conexión.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="er-card">
      <div className="er-header">
        <div className="er-icon">💱</div>
        <div>
          <h3 className="er-title">Tasa de Cambio BCV</h3>
          <p className="er-sub">Dólar oficial BCV en Bolívares (Bs.)</p>
        </div>
      </div>

      {loading ? (
        <div className="er-skeleton" />
      ) : error ? (
        <div className="er-alert err">{error}</div>
      ) : (
        <>
          <div className="er-rate-display">
            <span className="er-rate-label">$1 USD =</span>
            <span className="er-rate-value">
              {rate ? formatBs(rate.rate_usd_bs) : '—'}
            </span>
          </div>
          {rate && (
            <p className="er-meta">
              Última actualización:{' '}
              <strong>{new Date(rate.updated_at).toLocaleString('es-VE')}</strong>
              {rate.admin_name && <> · por <strong>{rate.admin_name}</strong></>}
            </p>
          )}
        </>
      )}

      {saveMsg && (
        <div className={`er-alert ${saveMsg.type}`}>{saveMsg.text}</div>
      )}

      {!editing ? (
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={startEdit} disabled={loading}>
          <span className="material-icons" style={{ fontSize: '1rem' }}>edit</span>
          Actualizar Tasa
        </button>
      ) : (
        <div className="er-form">
          <div className="form-group">
            <label className="form-label">Nueva Tasa (Bs. por 1 USD)</label>
            <input
              className="form-input"
              type="number"
              step="0.01"
              min="0.01"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              placeholder="Ej: 36.50"
              autoFocus
            />
            <span className="er-preview">
              $100 USD = {newRate && !isNaN(parseFloat(newRate))
                ? `Bs. ${(parseFloat(newRate) * 100).toLocaleString('es-VE', { minimumFractionDigits: 2 })}`
                : '—'}
            </span>
          </div>
          <div className="action-btns" style={{ marginTop: 4 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar Tasa'}
            </button>
            <button className="btn btn-outline" onClick={() => { setEditing(false); setSaveMsg(null); }} disabled={saving}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
