'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  sanitizePhoneInput,
  validateEmail,
  validateName,
  validatePassword,
  validateVenezuelanPhone,
} from '@/lib/validation';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

type RegErrors = Partial<Record<'name' | 'email' | 'phone' | 'password', string>>;

export default function AuthModal({ open, onClose }: AuthModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loginAlert, setLoginAlert] = useState('');
  const [regAlert, setRegAlert] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);

  // ── Registro (campos controlados para validar en vivo) ─────────────────────
  const [reg, setReg] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [regErrors, setRegErrors] = useState<RegErrors>({});

  function setRegField(field: keyof typeof reg, value: string) {
    setReg((prev) => ({ ...prev, [field]: value }));
  }

  /** Valida un campo del registro y guarda/limpia su mensaje de error. */
  function validateRegField(field: keyof RegErrors, value: string) {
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
    setRegErrors((prev) => {
      const next = { ...prev };
      if (check.valid) delete next[field];
      else next[field] = check.error;
      return next;
    });
    return check.valid;
  }

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setLoginAlert('');
    const form = e.currentTarget;
    const email = (form.querySelector('#loginEmail') as HTMLInputElement).value;
    const password = (form.querySelector('#loginPass') as HTMLInputElement).value;

    try {
      const res = await fetch('/api/auth?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.user.role === 'admin') {
          router.push('/admin/dashboard');
          router.refresh();
          onClose();
        } else {
          router.push('/client/panel');
          router.refresh();
          onClose();
        }
      } else {
        setLoginAlert(data.error ?? 'Error al iniciar sesión.');
      }
    } catch {
      setLoginAlert('Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setRegAlert('');
    setRegErrors({});

    const name = `${reg.firstName} ${reg.lastName}`.trim();

    // Validación en el cliente antes de enviar
    const nameOk = validateRegField('name', name);
    const emailOk = validateRegField('email', reg.email);
    const phoneOk = validateRegField('phone', reg.phone);
    const passOk = validateRegField('password', reg.password);

    if (!nameOk || !emailOk || !phoneOk || !passOk) {
      setRegAlert('Revisa los campos marcados antes de crear la cuenta.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth?action=register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: reg.email.trim(),
          phone: reg.phone.trim(),
          password: reg.password,
        }),
      });
      const data = await res.json();
      if (data.success) {
        router.push('/client/panel');
        router.refresh();
        onClose();
      } else {
        setRegAlert(data.error ?? 'Error al registrarse.');
      }
    } catch {
      setRegAlert('Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`modal-overlay ${open ? 'open' : ''}`} id="authModal" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card">
        <button className="modal-close" id="modalClose" onClick={onClose}>
          <span className="material-icons" style={{ fontSize: '1.1rem' }}>close</span>
        </button>
        <div className="modal-logo" style={{ display: 'flex', justifyContent: 'center' }}>
          <span style={{ position: 'relative', display: 'inline-block', width: 120, height: 48 }}>
            <Image src="/images/LOGO.png" alt="ProverClean" fill sizes="120px" style={{ objectFit: 'contain' }} />
          </span>
        </div>
        <div className="auth-tabs">
          <div className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>Iniciar Sesión</div>
          <div className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>Registrarse</div>
        </div>

        {/* Login */}
        <form className={`auth-form ${tab === 'login' ? 'active' : ''}`} id="formLogin" onSubmit={handleLogin}>
          {loginAlert && <div className="alert show alert-error">{loginAlert}</div>}
          <div className="form-group">
            <label className="form-label">Correo electrónico</label>
            <input id="loginEmail" className="form-control" type="email" placeholder="tu@correo.com" required />
          </div>
          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <div className="input-group">
              <input id="loginPass" className="form-control" type={showPass ? 'text' : 'password'} placeholder="••••••••" required />
              <span className="input-toggle-pass" onClick={() => setShowPass(!showPass)}>
                <span className="material-icons" style={{ fontSize: '1.15rem' }}>{showPass ? 'visibility_off' : 'visibility'}</span>
              </span>
            </div>
          </div>
          <button className="btn btn-primary w-full mt-4" type="submit" disabled={loading}>
            {loading ? 'Iniciando...' : 'Iniciar Sesión'}
          </button>
          <p className="text-center mt-4" style={{ fontSize: '0.82rem', color: 'var(--text-sub)' }}>
            ¿Eres administrador?{' '}
            <a
              href="#"
              style={{ color: 'var(--blue-light)' }}
              onClick={(e) => { e.preventDefault(); (document.getElementById('loginEmail') as HTMLInputElement).value = 'admin@proverclean.com'; }}
            >
              Usar cuenta admin
            </a>
          </p>
        </form>

        {/* Register */}
        <form className={`auth-form ${tab === 'register' ? 'active' : ''}`} id="formRegister" onSubmit={handleRegister}>
          {regAlert && <div className="alert show alert-error">{regAlert}</div>}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Nombre</label>
              <input
                id="regName"
                className={`form-control ${regErrors.name ? 'is-invalid' : ''}`}
                type="text"
                placeholder="Juan"
                value={reg.firstName}
                onChange={(e) => setRegField('firstName', e.target.value)}
                onBlur={() => validateRegField('name', `${reg.firstName} ${reg.lastName}`.trim())}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Apellido</label>
              <input
                id="regLastname"
                className="form-control"
                type="text"
                placeholder="García"
                value={reg.lastName}
                onChange={(e) => setRegField('lastName', e.target.value)}
              />
            </div>
          </div>
          {regErrors.name && <span className="field-error">{regErrors.name}</span>}
          <div className="form-group">
            <label className="form-label">Correo electrónico</label>
            <input
              id="regEmail"
              className={`form-control ${regErrors.email ? 'is-invalid' : ''}`}
              type="email"
              placeholder="tu@correo.com"
              value={reg.email}
              onChange={(e) => setRegField('email', e.target.value)}
              onBlur={() => validateRegField('email', reg.email)}
              required
            />
            {regErrors.email && <span className="field-error">{regErrors.email}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Teléfono</label>
            <input
              id="regPhone"
              className={`form-control ${regErrors.phone ? 'is-invalid' : ''}`}
              type="tel"
              inputMode="numeric"
              placeholder="0412-123-4567"
              value={reg.phone}
              onChange={(e) => setRegField('phone', sanitizePhoneInput(e.target.value))}
              onBlur={() => validateRegField('phone', reg.phone)}
            />
            {regErrors.phone
              ? <span className="field-error">{regErrors.phone}</span>
              : <span className="field-hint">Solo números. Celulares: 0412, 0414, 0416, 0424 o 0426.</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <div className="input-group">
              <input
                id="regPass"
                className={`form-control ${regErrors.password ? 'is-invalid' : ''}`}
                type={showRegPass ? 'text' : 'password'}
                placeholder="Mínimo 6 caracteres"
                value={reg.password}
                onChange={(e) => setRegField('password', e.target.value)}
                onBlur={() => validateRegField('password', reg.password)}
                required
              />
              <span className="input-toggle-pass" onClick={() => setShowRegPass(!showRegPass)}>
                <span className="material-icons" style={{ fontSize: '1.15rem' }}>{showRegPass ? 'visibility_off' : 'visibility'}</span>
              </span>
            </div>
            {regErrors.password && <span className="field-error">{regErrors.password}</span>}
          </div>
          <button className="btn btn-green w-full mt-4" type="submit" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
          </button>
        </form>
      </div>
    </div>
  );
}
