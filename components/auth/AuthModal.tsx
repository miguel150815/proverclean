'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AuthModal({ open, onClose }: AuthModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loginAlert, setLoginAlert] = useState('');
  const [regAlert, setRegAlert] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);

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
    const form = e.currentTarget;
    const firstName = (form.querySelector('#regName') as HTMLInputElement).value;
    const lastName = (form.querySelector('#regLastname') as HTMLInputElement).value;
    const name = `${firstName} ${lastName}`.trim();
    const email = (form.querySelector('#regEmail') as HTMLInputElement).value;
    const phone = (form.querySelector('#regPhone') as HTMLInputElement).value;
    const password = (form.querySelector('#regPass') as HTMLInputElement).value;

    try {
      const res = await fetch('/api/auth?action=register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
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
        <button className="modal-close" id="modalClose" onClick={onClose}>✕</button>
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
              <span className="input-toggle-pass" onClick={() => setShowPass(!showPass)}>👁</span>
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
              <input id="regName" className="form-control" type="text" placeholder="Juan" required />
            </div>
            <div className="form-group">
              <label className="form-label">Apellido</label>
              <input id="regLastname" className="form-control" type="text" placeholder="García" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Correo electrónico</label>
            <input id="regEmail" className="form-control" type="email" placeholder="tu@correo.com" required />
          </div>
          <div className="form-group">
            <label className="form-label">Teléfono</label>
            <input id="regPhone" className="form-control" type="tel" placeholder="0412-000-0000" />
          </div>
          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <div className="input-group">
              <input id="regPass" className="form-control" type={showRegPass ? 'text' : 'password'} placeholder="Mínimo 6 caracteres" required />
              <span className="input-toggle-pass" onClick={() => setShowRegPass(!showRegPass)}>👁</span>
            </div>
          </div>
          <button className="btn btn-green w-full mt-4" type="submit" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
          </button>
        </form>
      </div>
    </div>
  );
}
