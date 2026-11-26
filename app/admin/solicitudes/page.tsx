'use client';

import { useEffect, useState } from 'react';
import type { Invoice, ServiceRequest, RequestStatus } from '@/lib/types';
import InvoiceForm from '@/components/admin/InvoiceForm';

export default function RequestsAdminPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Facturas activas por solicitud → habilitar/deshabilitar "Generar Factura"
  const [invoicedRequestIds, setInvoicedRequestIds] = useState<Set<number>>(new Set());

  // Modal de generación de factura
  const [invoiceReq, setInvoiceReq] = useState<ServiceRequest | null>(null);
  const [invoiceFeedback, setInvoiceFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    fetchRequests();
  }, []);

  async function fetchRequests() {
    setLoading(true);
    try {
      const [res, resInv] = await Promise.all([
        fetch('/api/requests'),
        fetch('/api/invoices'),
      ]);
      const data = await res.json();
      if (data.success) setRequests(data.requests);

      const invData = await resInv.json();
      if (invData.success) {
        setInvoicedRequestIds(new Set(
          (invData.invoices as Invoice[])
            .filter((i) => i.status !== 'cancelled' && i.request_id)
            .map((i) => i.request_id as number)
        ));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: number, status: RequestStatus, notes: string | null) {
    try {
      const res = await fetch(`/api/requests?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, admin_notes: notes }),
      });
      const data = await res.json();
      if (data.success) {
        setRequests(requests.map(r => r.id === id ? { ...r, status, admin_notes: notes } : r));
        if (status === 'confirmed') {
          setFeedbackType('success');
          setInvoiceFeedback(
            `Solicitud #${id} aceptada. Usa el botón "Generar Factura" para emitir la factura del cliente.`
          );
          setTimeout(() => setInvoiceFeedback(''), 6000);
        }
      }
    } catch {
      alert('Error al actualizar');
    }
  }

  async function deleteRequest(id: number) {
    if (!confirm('¿Eliminar esta solicitud definitivamente?')) return;
    try {
      const res = await fetch(`/api/requests?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchRequests();
    } catch {
      alert('Error al eliminar');
    }
  }

  function openInvoiceModal(req: ServiceRequest) {
    setInvoiceFeedback('');
    setInvoiceReq(req);
  }

  function closeInvoiceModal() {
    setInvoiceReq(null);
  }

  const filtered = requests.filter(r => {
    const matchesSearch = 
      r.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.client_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.service_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === '' || r.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  /** ¿Se puede facturar esta solicitud? Activa (confirmada o avanzada) y sin factura activa */
  function canGenerateInvoice(r: ServiceRequest) {
    return (
      (r.status === 'confirmed' || r.status === 'in_progress' || r.status === 'completed') &&
      !invoicedRequestIds.has(r.id)
    );
  }

  return (
    <div>
      {invoiceFeedback && (
        <div className={`alert show alert-${feedbackType}`} style={{ marginBottom: 16 }}>
          {invoiceFeedback}
        </div>
      )}

      <div className="table-card">
        <div className="table-card-header">
          <h3>Solicitudes de Servicio</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input 
              type="text" 
              className="table-search" 
              placeholder="Buscar cliente, email..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '250px' }}
            />
            <select 
              className="form-control" 
              style={{ width: '180px', borderRadius: '50px', padding: '8px 14px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Cualquier estado</option>
              <option value="pending">Pendiente</option>
              <option value="confirmed">Confirmado</option>
              <option value="in_progress">En progreso</option>
              <option value="completed">Completado</option>
              <option value="cancelled">Cancelado</option>
            </select>
          </div>
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Fecha Pref.</th>
                <th>Estado</th>
                <th>Factura</th>
                <th>Notas / Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>Cargando solicitudes...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>No se encontraron solicitudes.</td></tr>
              ) : (
                filtered.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{req.client_name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-sub)' }}>{req.client_phone}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{req.client_email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{req.service_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {req.address}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{new Date(req.preferred_date).toLocaleDateString()}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)' }}>{req.preferred_time || 'Sin hora'}</div>
                    </td>
                    <td>
                      <select 
                        className={`status-select status-${req.status}`}
                        value={req.status}
                        onChange={(e) => updateStatus(req.id, e.target.value as RequestStatus, req.admin_notes ?? null)}
                      >
                        <option value="pending">Pendiente</option>
                        <option value="confirmed">Confirmado</option>
                        <option value="in_progress">En progreso</option>
                        <option value="completed">Completado</option>
                        <option value="cancelled">Cancelado</option>
                      </select>
                    </td>
                    <td>
                      {canGenerateInvoice(req) ? (
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => openInvoiceModal(req)}
                          title={`Generar factura para la solicitud #${req.id}`}
                        >
                          <span className="material-icons" style={{ fontSize: '1rem' }}>receipt_long</span>
                          Generar Factura
                        </button>
                      ) : invoicedRequestIds.has(req.id) ? (
                        <span style={{ fontSize: '0.78rem', color: 'var(--green)', fontWeight: 600, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <span className="material-icons" style={{ fontSize: '1rem' }}>receipt_long</span>
                          Facturada
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <textarea 
                          className="form-control" 
                          style={{ minHeight: '40px', fontSize: '0.75rem', padding: '6px' }}
                          placeholder="Notas admin..."
                          defaultValue={req.admin_notes || ''}
                          onBlur={(e) => {
                            if (e.target.value !== (req.admin_notes || '')) {
                              updateStatus(req.id, req.status, e.target.value);
                            }
                          }}
                        />
                        <button className="btn-icon del" onClick={() => deleteRequest(req.id)}>
                          <span className="material-icons">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal: Generar Factura (datos pre-cargados de la solicitud) ── */}
      {invoiceReq && (
        <div className="form-modal-overlay open">
          <div className="form-modal" style={{ maxWidth: 780, maxHeight: '90vh', overflowY: 'auto' }}>
            <InvoiceForm
              defaultRequestId={invoiceReq.id}
              defaultClientId={invoiceReq.client_id ?? null}
              defaultClientName={invoiceReq.client_name}
              defaultClientEmail={invoiceReq.client_email}
              defaultClientPhone={invoiceReq.client_phone}
              defaultClientAddress={[invoiceReq.address, invoiceReq.municipality].filter(Boolean).join(', ')}
              defaultServiceName={invoiceReq.service_name}
              defaultServiceDescription={invoiceReq.description}
              onCreated={() => {
                closeInvoiceModal();
                fetchRequests();
              }}
              onCancel={closeInvoiceModal}
            />
          </div>
        </div>
      )}
    </div>
  );
}
