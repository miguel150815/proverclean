'use client';

import { useEffect, useState } from 'react';
import type { Service } from '@/lib/types';
import Image from 'next/image';

export default function ServicesAdminPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSvc, setEditingSvc] = useState<Partial<Service> | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const quickImages = [
    { label: 'Oficinas', url: '/images/services/servicio-oficinas.png' },
    { label: 'Obras Civiles', url: '/images/services/servicio-obras-civiles.png' },
    { label: 'Tanques de agua', url: '/images/services/servicio-tanques-agua.png' },
    { label: 'Productos', url: '/images/services/servicio-productos.png' },
    { label: 'Saniduct', url: '/images/services/servicio-saniduct.png' },
  ];

  useEffect(() => {
    fetchServices();
  }, []);

  async function fetchServices() {
    setLoading(true);
    try {
      const res = await fetch('/api/services');
      const data = await res.json();
      if (data.success) setServices(data.services);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingSvc({
      name: '',
      description: '',
      short_desc: '',
      price_range: 'Consultar',
      icon: 'cleaning_services',
      is_active: true
    });
    setFormError('');
    setImageFile(null);
    setModalOpen(true);
  }

  function openEdit(svc: Service) {
    setEditingSvc(svc);
    setFormError('');
    setImageFile(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSvc) return;
    setFormLoading(true);
    setFormError('');

    try {
      let imageUrl = editingSvc.image_url;

      // Upload image if selected
      if (imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);
        const upRes = await fetch('/api/upload', { method: 'POST', body: formData });
        const upData = await upRes.json();
        if (upData.success) imageUrl = upData.url;
        else throw new Error(upData.error || 'Error subiendo imagen');
      }

      const method = editingSvc.id ? 'PUT' : 'POST';
      const url = editingSvc.id ? `/api/services?id=${editingSvc.id}` : '/api/services';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editingSvc, image_url: imageUrl }),
      });
      const data = await res.json();

      if (data.success) {
        setModalOpen(false);
        fetchServices();
      } else {
        setFormError(data.error || 'Error al guardar.');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error de servidor.');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('¿Estás seguro de eliminar este servicio?')) return;
    try {
      const res = await fetch(`/api/services?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchServices();
    } catch {
      alert('Error al eliminar');
    }
  }

  const filtered = services.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="table-card">
        <div className="table-card-header">
          <h3>Gestión de Servicios</h3>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input 
              type="text" 
              className="table-search" 
              placeholder="Buscar..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button className="btn btn-green btn-sm" onClick={openCreate}>
              <span className="material-icons" style={{ fontSize: '1rem' }}>add</span> Nuevo Servicio
            </button>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Imagen</th>
                <th>Nombre</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '30px' }}>Cargando servicios...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '30px' }}>No se encontraron servicios.</td></tr>
              ) : (
                filtered.map((svc) => (
                  <tr key={svc.id}>
                    <td>
                      {svc.image_url ? (
                        <Image src={svc.image_url} alt={svc.name} width={40} height={40} style={{ borderRadius: '6px', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: 40, height: 40, background: 'var(--bg-input)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span className="material-icons" style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>{svc.icon}</span>
                        </div>
                      )}
                    </td>
                    <td><div style={{ fontWeight: 600 }}>{svc.name}</div></td>
                    <td>{svc.price_range}</td>
                    <td>
                      <span className={svc.is_active ? 'tbl-active' : 'tbl-inactive'}>
                        <span className="material-icons" style={{ fontSize: '1rem' }}>{svc.is_active ? 'check_circle' : 'cancel'}</span>
                        {svc.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="action-btns">
                        <button className="btn-icon edit" onClick={() => openEdit(svc)}><span className="material-icons">edit</span></button>
                        <button className="btn-icon del" onClick={() => handleDelete(svc.id)}><span className="material-icons">delete</span></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal CRUD */}
      <div className={`form-modal-overlay ${modalOpen ? 'open' : ''}`}>
        <div className="form-modal">
          <div className="form-modal-title">{editingSvc?.id ? 'Editar Servicio' : 'Nuevo Servicio'}</div>
          {formError && <div className="alert show alert-error">{formError}</div>}
          
          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Nombre del Servicio *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={editingSvc?.name || ''} 
                  onChange={(e) => setEditingSvc({...editingSvc!, name: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rango de Precio</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={editingSvc?.price_range || ''} 
                  onChange={(e) => setEditingSvc({...editingSvc!, price_range: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ícono (Material Name)</label>
                <select 
                  className="form-control"
                  value={editingSvc?.icon || 'cleaning_services'}
                  onChange={(e) => setEditingSvc({...editingSvc!, icon: e.target.value})}
                >
                  <option value="sanitizer">sanitizer</option>
                  <option value="people">people</option>
                  <option value="inventory">inventory</option>
                  <option value="air">air</option>
                  <option value="cleaning_services">cleaning_services</option>
                </select>
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Descripción Corta</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={editingSvc?.short_desc || ''} 
                  onChange={(e) => setEditingSvc({...editingSvc!, short_desc: e.target.value})}
                />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Descripción Detallada *</label>
                <textarea 
                  className="form-control" 
                  rows={4}
                  value={editingSvc?.description || ''} 
                  onChange={(e) => setEditingSvc({...editingSvc!, description: e.target.value})}
                  required
                />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Imagen (Sustituye la actual si seleccionas una)</label>
                <input 
                  type="file" 
                  className="form-control" 
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">O selecciona una de estas (rápido)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                  {quickImages.map((img) => {
                    const active = editingSvc?.image_url === img.url;
                    return (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() => {
                          setEditingSvc({ ...editingSvc!, image_url: img.url });
                          setImageFile(null);
                        }}
                        style={{
                          background: active ? 'rgba(108,179,63,0.10)' : 'var(--bg-input)',
                          border: active ? '1px solid rgba(108,179,63,0.5)' : '1px solid var(--border)',
                          borderRadius: 12,
                          padding: 10,
                          textAlign: 'left',
                          transition: 'var(--transition)',
                        }}
                        title={img.label}
                      >
                        <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)', marginBottom: 8 }}>
                          <Image src={img.url} alt={img.label} width={260} height={160} style={{ width: '100%', height: 90, objectFit: 'cover' }} />
                        </div>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>{img.label}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-sub)' }}>
                          {active ? 'Seleccionada' : 'Usar esta imagen'}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {editingSvc?.image_url ? (
                  <div style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-sub)' }}>
                    Imagen actual: <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{editingSvc.image_url}</span>
                  </div>
                ) : null}
              </div>
              <div className="form-group">
                <label className="form-label">Estado</label>
                <select 
                  className="form-control"
                  value={editingSvc?.is_active ? '1' : '0'}
                  onChange={(e) => setEditingSvc({...editingSvc!, is_active: e.target.value === '1'})}
                >
                  <option value="1">Activo</option>
                  <option value="0">Inactivo</option>
                </select>
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={formLoading}>
                {formLoading ? 'Guardando...' : 'Guardar Servicio'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
