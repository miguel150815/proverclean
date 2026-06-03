'use client';

import { useEffect, useMemo, useState } from 'react';
import type { User } from '@/lib/types';

type AdminUser = Pick<User, 'id' | 'name' | 'email' | 'phone' | 'role'> & { created_at?: string };

export default function AdminsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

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
    setModalOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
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
                <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Email *</label>
                <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Teléfono</label>
                <input className="form-control" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Contraseña *</label>
                <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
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

