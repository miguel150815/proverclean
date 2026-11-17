'use client';

import { useEffect, useMemo, useState } from 'react';
import type { User } from '@/lib/types';
import {
  sanitizePhoneInput,
  validateEmail,
  validateName,
  validatePassword,
  validateVenezuelanPhone,
} from '@/lib/validation';

type AdminUser = Pick<User, 'id' | 'name' | 'email' | 'phone' | 'role'> & { created_at?: string };

type FormErrors = Partial<Record<'name' | 'email' | 'phone' | 'password', string>>;

export default function AdminsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/admins', { cache: 'no-store' });
        const data = await res.json();
        if (!alive) return;
        if (data.success) setAdmins(data.admins ?? []);
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    if (!s) return admins;
    return admins.filter((a) =>
      a.name.toLowerCase().includes(s) ||
      a.email.toLowerCase().includes(s) ||
      (a.phone ?? '').toLowerCase().includes(s)
    );
  }, [admins, searchTerm]);

  function openCreate() {
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setFormError('');
    setFieldErrors({});
    setModalOpen(true);
  }

  /** Valida un campo del formulario y guarda/limpia su mensaje de error. */
  function validateField(field: keyof FormErrors, value: string) {
    let check;
    switch (field) {
      case 'name':
        check = validateName(value, { required: true });
        break;
      case 'email':
        check = validateEmail(value, { required: true });
        break;
      case 'phone':
        check = validateVenezuelanPhone(value);
        break;
      case 'password':
        check = validatePassword(value);
        break;
      default:
        check = { valid: true };
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (check.valid) delete next[field];
      else next[field] = check.error;
      return next;
    });
    return check.valid;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    setFieldErrors({});

    // Validación en el cliente antes de enviar
    const nameOk = validateField('name', name);
    const emailOk = validateField('email', email);
    const phoneOk = validateField('phone', phone);
    const passOk = validateField('password', password);

    if (!nameOk || !emailOk || !phoneOk || !passOk) {
      setFormError('Revisa los campos marcados antes de crear el administrador.');
      setFormLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || 'Error al crear admin.');
        return;
      }
      setModalOpen(false);
      setLoading(true);
      try {
        const res2 = await fetch('/api/admins', { cache: 'no-store' });
        const data2 = await res2.json();
        if (data2.success) setAdmins(data2.admins ?? []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al crear admin.');
    } finally {
      setFormLoading(false);
    }
  }

  return (
    <div>
      <div className="table-card">
        <div className="table-card-header">
          <h3>Administradores</h3>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              className="table-search"
              placeholder="🔍 Buscar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button className="btn btn-green btn-sm" onClick={openCreate}>
              <span className="material-icons" style={{ fontSize: '1rem' }}>add</span> Nuevo Admin
            </button>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Teléfono</th>
                <th>Creado</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '30px' }}>Cargando admins...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '30px' }}>No hay administradores.</td></tr>
              ) : (
                filtered.map((a) => (
                  <tr key={`${a.id}`}>
                    <td><div style={{ fontWeight: 600 }}>{a.name}</div></td>
                    <td>{a.email}</td>
                    <td>{a.phone || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>{a.created_at ? new Date(a.created_at).toLocaleDateString() : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal create */}
      <div className={`form-modal-overlay ${modalOpen ? 'open' : ''}`}>
        <div className="form-modal">
          <div className="form-modal-title">Nuevo Administrador</div>
          {formError && <div className="alert show alert-error">{formError}</div>}

          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Nombre *</label>
                <input
                  className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => validateField('name', name)}
                  required
                />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => validateField('email', email)}
                  required
                />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Teléfono</label>
                <input
                  className={`form-control ${fieldErrors.phone ? 'is-invalid' : ''}`}
                  type="tel"
                  inputMode="numeric"
                  placeholder="0412-123-4567"
                  value={phone}
                  onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                  onBlur={() => validateField('phone', phone)}
                />
                {fieldErrors.phone
                  ? <span className="field-error">{fieldErrors.phone}</span>
                  : <span className="field-hint">Solo números. Celulares: 0412, 0414, 0416, 0424 o 0426.</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Contraseña *</label>
                <input
                  type="password"
                  className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => validateField('password', password)}
                  required
                />
                {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={formLoading}>
                {formLoading ? 'Creando...' : 'Crear Admin'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

