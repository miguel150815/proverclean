'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Service, ServiceRequest, Invoice, User } from '@/lib/types';
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/types';
import InvoiceDownloadButton from '@/components/client/InvoiceDownloadButton';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { sanitizePhoneInput, validateVenezuelanPhone } from '@/lib/validation';

const ICON_MAP: Record<string, string> = {
  sanitizer: 'sanitizer',
  people: 'groups',
  inventory: 'inventory_2',
  air: 'air',
  cleaning_services: 'cleaning_services',
};

export default function ClientPanelPage() {
  const router = useRouter();
  const [me, setMe] = useState<User | null>(null);
  const [loadingMe, setLoadingMe] = useState(true);

  // Services
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);

  // My requests
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Mis facturas (para el botón "Descargar Factura" en el detalle del servicio)
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  // Error / alerts
  const [error, setError] = useState('');
  const [formAlert, setFormAlert] = useState('');
  const [formAlertType, setFormAlertType] = useState<'success' | 'error'>('success');

  // Modal for new request
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  const title = useMemo(() => {
    if (!me) return 'Panel de Cliente';
    return `Bienvenido, ${me.name}`;
  }, [me]);

  // ── Auth check ────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingMe(true);
      setError('');
      try {
        async function fetchMeOnce() {
          const res = await fetch('/api/auth?action=me', { cache: 'no-store' });
          const data = await res.json().catch(() => null);
          return { res, data };
        }

        let { data } = await fetchMeOnce();
        if (!data?.success || !data.user) {
          await new Promise((r) => setTimeout(r, 250));
          ({ data } = await fetchMeOnce());
        }

        if (!data?.success || !data.user) {
          if (!cancelled) router.replace('/?auth=1');
          return;
        }
        if (data.user.role !== 'client') {
          if (!cancelled) router.replace(data.user.role === 'admin' ? '/admin/dashboard' : '/?auth=1');
          return;
        }
        if (!cancelled) setMe(data.user);
      } catch {
        if (!cancelled) router.replace('/?auth=1');
      } finally {
        if (!cancelled) setLoadingMe(false);
      }
    })();
    return () => { cancelled = true; };
  }, [router]);

  // ── Load services ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) setLoadingServices(true);
    }, 0);
    fetch('/api/services')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.success) setServices(d.services ?? []);
      })
      .catch(() => {/* silent */ })
      .finally(() => {
        clearTimeout(timer);
        if (!cancelled) setLoadingServices(false);
      });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [me]);

  // ── Load my requests ──────────────────────────────────────────────────────
  const loadRequests = async () => {
    setLoadingRequests(true);
    setError('');
    try {
      const res = await fetch('/api/requests');
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || 'Error al cargar solicitudes.');
      setRequests(data.requests ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al cargar solicitudes.');
    } finally {
      setLoadingRequests(false);
    }
  };

  // ── Load my invoices ─────────────────────────────────────────────────────
  const loadInvoices = async () => {
    try {
      const res = await fetch('/api/invoices', { cache: 'no-store' });
      const data = await res.json();
      // El endpoint devuelve únicamente las facturas del cliente autenticado.
      if (data?.success) setInvoices(data.invoices ?? []);
    } catch {
      // las facturas son opcionales para el panel, no bloquean la vista
    }
  };

  useEffect(() => {
    if (!me?.id) return;
    const timer = setTimeout(() => {
      loadRequests();
      loadInvoices();
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [me?.id]);

  // ── Logout ────────────────────────────────────────────────────────────────
  async function logout() {
    await fetch('/api/auth?action=logout', { method: 'POST' }).catch(() => null);
    router.replace('/');
    router.refresh();
  }

  // Factura por solicitud → botón "Descargar Factura" en cada servicio.
  // Solo cuentan las facturas ya emitidas/pagadas; borradores o canceladas
  // hacen que el servicio muestre "Factura en proceso".
  const invoiceByRequest = useMemo(() => {
    const map = new Map<number, Invoice>();
    for (const inv of invoices) {
      if (inv.request_id && (inv.status === 'issued' || inv.status === 'paid')) {
        map.set(inv.request_id, inv);
      }
    }
    return map;
  }, [invoices]);

  // ── Open modal ────────────────────────────────────────────────────────────
  function openModal(svc?: Service) {
    setSelectedService(svc ?? null);
    setFormAlert('');
    setModalOpen(true);
  }
  function closeModal() {
    setModalOpen(false);
    setSelectedService(null);
    setPhoneError('');
    formRef.current?.reset();
  }

  // ── Submit new request ────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!me) return;
    setSubmitting(true);
    setFormAlert('');

    const form = e.currentTarget;
    const getValue = (id: string) => (form.querySelector(`#cf-${id}`) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null)?.value ?? '';

    const rawServiceVal = getValue('service');
    const resolvedServiceId: number | null =
      selectedService?.id ?? (rawServiceVal ? parseInt(rawServiceVal) : null) ?? null;
    const serviceSelectEl = form.querySelector('#cf-service') as HTMLSelectElement | null;
    const resolvedServiceName: string =
      selectedService?.name ??
      (serviceSelectEl?.selectedOptions[0]?.value ? (serviceSelectEl.selectedOptions[0]?.text ?? 'Sin especificar') : 'Sin especificar');

    const payload = {
      client_name: me.name,
      client_email: me.email,
      client_phone: getValue('phone') || (me.phone ?? ''),
      service_id: resolvedServiceId,
      service_name: resolvedServiceName,
      address: getValue('address'),
      municipality: getValue('municipality'),
      preferred_date: getValue('date'),
      preferred_time: getValue('time') || null,
      description: getValue('description'),
    };

    if (!payload.address || !payload.preferred_date) {
      setFormAlertType('error');
      setFormAlert('Por favor completa la dirección y la fecha preferida.');
      setSubmitting(false);
      return;
    }

    // ── Validación del teléfono (formato venezolano) ────────────────────────
    const phoneCheck = validateVenezuelanPhone(payload.client_phone ?? '');
    if (!phoneCheck.valid) {
      setPhoneError(phoneCheck.error ?? 'Revisa el número de teléfono.');
      setFormAlertType('error');
      setFormAlert(phoneCheck.error ?? 'Revisa el número de teléfono.');
      setSubmitting(false);
      return;
    }
    setPhoneError('');
    payload.client_phone = phoneCheck.value ?? '';

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setFormAlertType('success');
        setFormAlert('Solicitud enviada correctamente.');
        setTimeout(() => {
          closeModal();
          loadRequests();
        }, 1500);
      } else {
        setFormAlertType('error');
        setFormAlert(json.error ?? 'Error al enviar la solicitud.');
      }
    } catch {
      setFormAlertType('error');
      setFormAlert('Error de conexión. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loadingMe) {
    return (
      <main className="section">
        <div className="container">
          <div className="section-header">
            <h2>Cargando…</h2>
          </div>
        </div>
      </main>
    );
  }

  // ── Today's date for min attribute ────────────────────────────────────────
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <>
      <main className="section" style={{ minHeight: '100vh', paddingTop: 32 }}>
        <div className="container" style={{ maxWidth: 960 }}>

          {/* ── Header ── */}
          <div className="section-header" style={{ marginBottom: 32, textAlign: 'left' }}>
            <div className="section-label">Cliente</div>
            <h2 style={{ marginBottom: 4 }}>{title}</h2>
            <p style={{ color: 'var(--text-sub)', marginBottom: 16 }}>{me?.email}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <button className="btn btn-primary btn-sm" onClick={() => openModal()}>
                <span className="material-icons" style={{ fontSize: '1rem' }}>add_circle</span>
                Nueva Solicitud
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => router.push('/')}>
                Volver al inicio
              </button>
              <button className="btn btn-outline btn-sm" onClick={logout}>
                Cerrar sesión
              </button>
              <ThemeToggle />
            </div>
          </div>

          {/* ── Global error ── */}
          {error && (
            <div className="alert show alert-error" style={{ marginBottom: 16 }}>{error}</div>
          )}

          {/* ── Services catalog ── */}
          <div className="card" style={{ padding: '24px 20px', marginBottom: 28 }}>
            <h3 style={{ marginBottom: 4 }}>Nuestros Servicios</h3>
            <p style={{ color: 'var(--text-sub)', fontSize: '0.9rem', marginBottom: 18 }}>
              Selecciona un servicio para solicitar una cotización.
            </p>

            {loadingServices ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 14 }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="service-card-skeleton" style={{ height: 120, animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            ) : services.length === 0 ? (
              <div style={{ color: 'var(--text-sub)', padding: '12px 0' }}>
                Aún no hay servicios disponibles.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 14 }}>
                {services.map((svc) => (
                  <div key={svc.id} className="service-card" style={{ padding: '18px 16px', cursor: 'pointer' }}>
                    <div className="service-icon" style={{ fontSize: '2rem', marginBottom: 8 }}>
                      <span className="material-icons">{ICON_MAP[svc.icon ?? ''] ?? 'cleaning_services'}</span>
                    </div>
                    <h4 style={{ fontWeight: 700, marginBottom: 4, fontSize: '0.95rem' }}>{svc.name}</h4>
                    <p style={{ color: 'var(--text-sub)', fontSize: '0.82rem', marginBottom: 10 }}>
                      {svc.short_desc ?? svc.description.slice(0, 80) + '…'}
                    </p>
                    <span className="service-price" style={{ fontSize: '0.82rem' }}>{svc.price_range}</span>
                    <div style={{ marginTop: 12 }}>
                      <button
                        className="btn btn-primary btn-sm w-full"
                        onClick={() => openModal(svc)}
                      >
                        Solicitar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── My requests ── */}
          <div className="card" style={{ padding: '24px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0 }}>Mis Solicitudes</h3>
              <button className="btn btn-outline btn-sm" onClick={loadRequests} disabled={loadingRequests}>
                <span className="material-icons" style={{ fontSize: '1rem' }}>refresh</span>
                Actualizar
              </button>
            </div>

            {loadingRequests ? (
              <div style={{ color: 'var(--text-sub)' }}>Cargando solicitudes…</div>
            ) : requests.length === 0 ? (
              <div style={{ color: 'var(--text-sub)', textAlign: 'center', padding: '28px 0' }}>
                <div style={{ marginBottom: 8 }}>
                  <span className="material-icons" style={{ fontSize: '2.5rem', color: 'var(--green)' }}>assignment</span>
                </div>
                <p>Aún no tienes solicitudes. ¡Solicita tu primer servicio!</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {requests.map((r) => {
                  const status = r.status as keyof typeof STATUS_LABELS;
                  const linkedInvoice = invoiceByRequest.get(r.id);
                  return (
                    <div key={r.id} className="service-card" style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 700, marginBottom: 4 }}>{r.service_name || 'Sin especificar'}</div>
                          <div style={{ color: 'var(--text-sub)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="material-icons" style={{ fontSize: '1rem' }}>calendar_month</span>
                            {r.preferred_date}
                            {r.preferred_time ? ` · ${r.preferred_time}` : ''}
                          </div>
                          {r.address && (
                            <div style={{ color: 'var(--text-sub)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span className="material-icons" style={{ fontSize: '1rem' }}>place</span>
                              {r.address}
                            </div>
                          )}
                        </div>
                        <span style={{
                          display: 'inline-block',
                          padding: '3px 12px',
                          borderRadius: 999,
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          background: STATUS_COLORS[status] + '22',
                          color: STATUS_COLORS[status],
                          border: `1px solid ${STATUS_COLORS[status]}44`,
                          whiteSpace: 'nowrap',
                        }}>
                          {STATUS_LABELS[status] ?? status}
                        </span>
                      </div>
                      {r.description && (
                        <div style={{ marginTop: 8, color: 'var(--text-sub)', fontSize: '0.85rem' }}>
                          {r.description}
                        </div>
                      )}
                      {r.admin_notes && (
                        <div style={{ marginTop: 8, padding: '8px 12px', background: 'var(--bg-card)', borderRadius: 8, fontSize: '0.85rem' }}>
                          <strong>Nota del admin:</strong> {r.admin_notes}
                        </div>
                      )}
                      {/* Estado de la factura para el cliente:
                          · Sin factura (o borrador) → "Factura en proceso"
                          · Factura emitida por el admin → botón de descarga PDF */}
                      {linkedInvoice ? (
                        <div style={{ marginTop: 10, padding: '10px 12px', background: 'var(--bg-card)', borderRadius: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span className="material-icons" style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>receipt_long</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                              Factura {linkedInvoice.invoice_number}
                            </span>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-sub)' }}>
                              Total: ${linkedInvoice.total_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })} ·{' '}
                              Bs. {linkedInvoice.total_bs.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                          <InvoiceDownloadButton invoice={linkedInvoice} />
                        </div>
                      ) : (r.status === 'confirmed' || r.status === 'in_progress' || r.status === 'completed') ? (
                        <div style={{ marginTop: 10 }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 12px',
                            borderRadius: 999,
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            background: 'rgba(245,158,11,0.14)',
                            color: '#d97706',
                            border: '1px solid rgba(245,158,11,0.35)',
                            whiteSpace: 'nowrap',
                          }}>
                            <span className="material-icons" style={{ fontSize: '0.95rem' }}>hourglass_top</span>
                            Factura en proceso
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── New Request Modal ── */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 16,
          }}
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: 16,
            padding: '28px 24px',
            width: '100%',
            maxWidth: 520,
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0 }}>
                {selectedService ? `Solicitar: ${selectedService.name}` : 'Nueva Solicitud de Servicio'}
              </h3>
              <button
                onClick={closeModal}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-sub)', lineHeight: 1, display: 'flex' }}
              >
                <span className="material-icons">close</span>
              </button>
            </div>

            {formAlert && (
              <div className={`alert show alert-${formAlertType}`} style={{ marginBottom: 16 }}>{formAlert}</div>
            )}

            <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Service selector — only when no specific service is pre-selected */}
              {!selectedService && (
                <div className="form-group">
                  <label className="form-label" htmlFor="cf-service">Servicio</label>
                  <select id="cf-service" className="form-control">
                    <option value="">Seleccionar servicio…</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Phone */}
              <div className="form-group">
                <label className="form-label" htmlFor="cf-phone">Teléfono de contacto</label>
                <input
                  id="cf-phone"
                  className={`form-control ${phoneError ? 'is-invalid' : ''}`}
                  type="tel"
                  inputMode="numeric"
                  placeholder="0412-123-4567"
                  defaultValue={me?.phone ?? ''}
                  onChange={(e) => {
                    e.target.value = sanitizePhoneInput(e.target.value);
                    if (phoneError) setPhoneError('');
                  }}
                  onBlur={(e) => {
                    const check = validateVenezuelanPhone(e.target.value);
                    setPhoneError(check.valid ? '' : (check.error ?? ''));
                  }}
                />
                {phoneError
                  ? <span className="field-error">{phoneError}</span>
                  : <span className="field-hint">Solo números. Celulares: 0412, 0414, 0416, 0424 o 0426.</span>}
              </div>

              <div className="form-row">
                {/* Date */}
                <div className="form-group">
                  <label className="form-label" htmlFor="cf-date">Fecha preferida <span style={{ color: 'var(--primary)' }}>*</span></label>
                  <input
                    id="cf-date"
                    className="form-control"
                    type="date"
                    min={todayStr}
                    required
                  />
                </div>
                {/* Time */}
                <div className="form-group">
                  <label className="form-label" htmlFor="cf-time">Hora preferida</label>
                  <input id="cf-time" className="form-control" type="time" />
                </div>
              </div>

              {/* Address */}
              <div className="form-group">
                <label className="form-label" htmlFor="cf-address">Dirección <span style={{ color: 'var(--primary)' }}>*</span></label>
                <input id="cf-address" className="form-control" type="text" placeholder="Av. Principal, Edif. X, Piso 3" required />
              </div>

              {/* Municipality */}
              <div className="form-group">
                <label className="form-label" htmlFor="cf-municipality">Municipio / Zona</label>
                <input id="cf-municipality" className="form-control" type="text" placeholder="Ingrese Direccion…" />
              </div>

              {/* Description */}
              <div className="form-group">
                <label className="form-label" htmlFor="cf-description">Detalles adicionales</label>
                <textarea
                  id="cf-description"
                  className="form-control"
                  rows={3}
                  placeholder="Describe el espacio o necesidades especiales…"
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="btn btn-outline" onClick={closeModal} style={{ flex: 1 }}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting} style={{ flex: 2 }}>
                  {submitting ? 'Enviando…' : 'Enviar Solicitud'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
