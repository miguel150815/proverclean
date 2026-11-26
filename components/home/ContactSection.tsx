'use client';

import { useEffect, useState, useRef } from 'react';
import type { Service } from '@/lib/types';
import {
  sanitizePhoneInput,
  validateEmail,
  validateName,
  validateVenezuelanPhone,
} from '@/lib/validation';

export default function ContactSection() {
  const [services, setServices] = useState<Service[]>([]);
  const [alertMsg, setAlertMsg] = useState('');
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');
  const [loading, setLoading] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    fetch('/api/services')
      .then((r) => r.json())
      .then((d) => { if (d?.success) setServices(d.services ?? []); })
      .catch(() => {/* silent */ });
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setAlertMsg('');

    const form = e.currentTarget;
    const getVal = (id: string) =>
      (form.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null)?.value ?? '';

    const serviceId = parseInt(getVal('c-service')) || null;
    const serviceSelect = form.querySelector('#c-service') as HTMLSelectElement | null;
    const rawServiceName = serviceSelect?.selectedOptions[0]?.text ?? '';
    // Only use the selected option text if it's a real service (not the placeholder)
    const resolvedServiceName = serviceId ? rawServiceName : 'Sin especificar';

    const preferredDate = getVal('c-date') || new Date().toISOString().split('T')[0];

    const data = {
      client_name: getVal('c-name'),
      client_phone: getVal('c-phone'),
      client_email: getVal('c-email'),
      service_id: serviceId,
      service_name: resolvedServiceName,
      address: getVal('c-address') || 'Caracas',
      municipality: getVal('c-municipality') || '',
      preferred_date: preferredDate,
      description: getVal('c-msg'),
    };

    // ── Validación de datos ──────────────────────────────────────────────────
    const nameCheck = validateName(data.client_name, { required: true });
    const emailCheck = validateEmail(data.client_email, { required: true });
    const phoneCheck = validateVenezuelanPhone(data.client_phone);

    if (!nameCheck.valid || !emailCheck.valid) {
      setAlertType('error');
      setAlertMsg(nameCheck.valid ? (emailCheck.error ?? '') : (nameCheck.error ?? ''));
      setLoading(false);
      return;
    }

    if (!phoneCheck.valid) {
      setPhoneError(phoneCheck.error ?? '');
      setAlertType('error');
      setAlertMsg(phoneCheck.error ?? 'Revisa el número de teléfono.');
      setLoading(false);
      return;
    }

    setPhoneError('');

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, client_phone: phoneCheck.value ?? '' }),
      });
      const json = await res.json();
      if (json.success) {
        setAlertType('success');
        setAlertMsg('Mensaje enviado. Nos comunicaremos contigo pronto.');
        formRef.current?.reset();
      } else {
        setAlertType('error');
        setAlertMsg(json.error ?? 'Error al enviar el mensaje.');
      }
    } catch {
      setAlertType('error');
      setAlertMsg('Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  const contacts = [
    { icon: 'call', label: 'Teléfonos', value: '0424-449-0854 | 0241-868-7711' },
    { icon: 'chat', label: 'WhatsApp', value: '+58 414-497-6027' },
    { icon: 'mail', label: 'Correo', value: 'ventas@proverclean.com' },
    { icon: 'schedule', label: 'Horario de Atención', value: 'Lunes a Viernes: 8:00 AM – 6:00 PM' },
    { icon: 'place', label: 'Ubicación', value: 'Oficinas en Caracas y Valencia, Venezuela' },
  ];

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <section id="contacto" className="section">
      <div className="container">
        <div className="section-header reveal">
          <div className="section-label">Contáctanos</div>
          <h2>Solicita tu <span className="gradient-text">presupuesto</span></h2>
          <p>Cuéntanos sobre tu espacio y te daremos una solución personalizada sin costo.</p>
        </div>

        <div className="contact-grid">
          <div className="contact-info reveal">
            <h3>Estamos en Caracas y Valencia</h3>
            <p>Nuestro equipo está listo para atenderte y brindarte la solución de limpieza que necesitas.</p>
            {contacts.map((c) => (
              <div key={c.label} className="contact-item">
                <div className="contact-item-icon"><span className="material-icons">{c.icon}</span></div>
                <div>
                  <div className="contact-item-label">{c.label}</div>
                  <div className="contact-item-value">{c.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="reveal reveal-delay-1">
            <div className="contact-form-card">
              <h3>Envíanos un mensaje</h3>
              {alertMsg && (
                <div className={`alert show alert-${alertType}`}>{alertMsg}</div>
              )}
              <form id="contactForm" ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-name">Nombre completo *</label>
                    <input id="c-name" className="form-control" type="text" placeholder="Juan García" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-phone">Teléfono</label>
                    <input
                      id="c-phone"
                      className={`form-control ${phoneError ? 'is-invalid' : ''}`}
                      type="tel"
                      inputMode="numeric"
                      placeholder="0412-123-4567"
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
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="c-email">Correo electrónico *</label>
                  <input id="c-email" className="form-control" type="email" placeholder="tu@correo.com" required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="c-service">Servicio de interés</label>
                  <select id="c-service" className="form-control">
                    <option value="">Seleccionar servicio...</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-address">Dirección</label>
                    <input id="c-address" className="form-control" type="text" placeholder="Av. Principal, Edif. X" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-municipality">Municipio</label>
                    <input id="c-municipality" className="form-control" type="text" placeholder="ingresa…" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="c-date">Fecha preferida</label>
                  <input id="c-date" className="form-control" type="date" min={todayStr} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="c-msg">Mensaje</label>
                  <textarea id="c-msg" className="form-control" placeholder="Cuéntanos sobre tu espacio y necesidades..." style={{ resize: 'vertical' }} />
                </div>
                <button type="submit" className="btn btn-primary w-full" id="btnContactSend" disabled={loading}>
                  <span className="material-icons" style={{ fontSize: '1rem' }}>send</span>
                  {loading ? 'Enviando...' : 'Enviar Mensaje'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
