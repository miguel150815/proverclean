'use client';

import { useState } from 'react';
import { useExchangeRate } from '@/lib/hooks/useExchangeRate';
import { sanitizeNumericInput, validateNumeric } from '@/lib/validation';

export default function ExchangeRatePanel() {
  const { rate, loading, error, refetch, formatBs } = useExchangeRate();
  const [editing, setEditing]   = useState(false);
  const [newRate, setNewRate]   = useState('');
  const [saving, setSaving]     = useState(false);
  const [saveMsg, setSaveMsg]   = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [rateError, setRateError] = useState('');

  function startEdit() {
    setNewRate(rate ? String(rate.rate_usd_bs) : '');
    setSaveMsg(null);
    setRateError('');
    setEditing(true);
  }

  async function handleSave() {
    const check = validateNumeric(newRate, {
      required: true,
      min: 0.01,
      max: 100000,
      label: 'La tasa de cambio',
    });
    if (!check.valid) {
      setRateError(check.error ?? 'Ingresa un número positivo válido.');
      setSaveMsg(null);
      return;
    }
    setRateError('');
    const val = Number(check.value);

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
        <div className="er-icon"><span className="material-icons">currency_exchange</span></div>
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
              className={`form-input ${rateError ? 'is-invalid' : ''}`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              value={newRate}
              onChange={(e) => {
                setNewRate(sanitizeNumericInput(e.target.value));
                if (rateError) setRateError('');
              }}
              onBlur={() => {
                const check = validateNumeric(newRate, {
                  required: true, min: 0.01, max: 100000, label: 'La tasa de cambio',
                });
                setRateError(check.valid ? '' : (check.error ?? ''));
              }}
              placeholder="Ej: 36.50"
              autoFocus
            />
            {rateError && <span className="field-error">{rateError}</span>}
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
            <button className="btn btn-outline" onClick={() => { setEditing(false); setSaveMsg(null); setRateError(''); }} disabled={saving}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
