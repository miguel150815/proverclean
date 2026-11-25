'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import ThemeToggle from '@/components/layout/ThemeToggle';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@proverclean.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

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
        } else {
          setError('No tienes permisos de administrador.');
        }
      } else {
        setError(data.error || 'Credenciales incorrectas.');
      }
    } catch {
      setError('Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-page)',
      padding: '20px',
      position: 'relative',
    }}>
      <div style={{ position: 'absolute', top: 20, right: 20 }}>
        <ThemeToggle />
      </div>
      <div className="modal-card" style={{ opacity: 1, visibility: 'visible', transform: 'none', position: 'relative', boxShadow: 'var(--shadow-lg)' }}>
        <div className="modal-logo">
          <span style={{ position: 'relative', display: 'inline-block', width: 120, height: 48 }}>
            <Image src="/images/LOGO.png" alt="ProverClean" fill sizes="120px" style={{ objectFit: 'contain' }} />
          </span>
        </div>
        <h2 style={{ textAlign: 'center', marginBottom: '24px', fontSize: '1.4rem' }}>Admin Access</h2>
        
        {error && <div className="alert show alert-error">{error}</div>}
        
        <form onSubmit={handleSubmit} className="auth-form active">
          <div className="form-group">
            <label className="form-label">Email de Administrador</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-primary w-full mt-4" disabled={loading}>
            {loading ? 'Validando...' : 'Entrar al Panel'}
          </button>
        </form>
        
        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.8rem', color: 'var(--text-sub)' }}>
          <Link href="/" style={{ color: 'var(--green)' }}>← Volver al sitio público</Link>
        </p>
      </div>
    </div>
  );
}
