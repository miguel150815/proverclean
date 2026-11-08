'use client';

import { useState } from 'react';
import type { Invoice } from '@/lib/types';
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_COLORS } from '@/lib/types';
import { downloadInvoicePdf } from '@/lib/invoice-pdf';

interface Props {
  invoice: Invoice;
  onClose?: () => void;
  onDelete?: () => void | Promise<void>;
}

function fmt(n: number, locale: string, currency?: string) {
  return n.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...(currency ? { style: 'currency', currency } : {}),
  });
}

export default function InvoiceDetail({ invoice, onClose, onDelete }: Props) {
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  function handlePrint() {
    window.print();
  }

  async function handleDownloadPdf() {
    setDownloading(true);
    setPdfError(false);
    try {
      await downloadInvoicePdf(invoice);
    } catch {
      setPdfError(true);
    } finally {
      setDownloading(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    await onDelete();
  }

  const statusColor = INVOICE_STATUS_COLORS[invoice.status];

  return (
    <div className="inv-detail" id="invoice-printable">
      {/* Toolbar – hidden when printing */}
      <div className="inv-detail-toolbar no-print">
        <button className="btn btn-primary" onClick={handleDownloadPdf} disabled={downloading}>
          <span className="material-icons" style={{ fontSize: '1rem' }}>download</span>
          {downloading ? 'Generando PDF…' : 'Descargar PDF'}
        </button>
        <button className="btn btn-outline" onClick={handlePrint}>
          <span className="material-icons" style={{ fontSize: '1rem' }}>print</span>
          Imprimir
        </button>
        {onDelete && (
          <button className="btn btn-outline" style={{ color: '#ef4444', borderColor: '#ef444455' }} onClick={handleDelete}>
            <span className="material-icons" style={{ fontSize: '1rem' }}>delete</span>
            Eliminar factura
          </button>
        )}
        {onClose && (
          <button className="btn btn-outline" onClick={onClose}>
            Cerrar
          </button>
        )}
      </div>

      {pdfError && (
        <div className="alert show alert-error" style={{ marginBottom: 12 }}>
          No se pudo generar el PDF. Inténtalo de nuevo.
        </div>
      )}

      {/* Invoice Document */}
      <div className="inv-doc">
        {/* Header */}
        <div className="inv-doc-header">
          <div className="inv-doc-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/LOGO.png" alt="ProverClean" className="inv-logo" />
            <div>
              <div className="inv-company-name">Prover<span>Clean</span></div>
              <div className="inv-company-sub">Servicios de Limpieza Profesional</div>
            </div>
          </div>
          <div className="inv-doc-meta">
            <div className="inv-number">{invoice.invoice_number}</div>
            <div className="inv-meta-row">
              <span>Emitida:</span>
              <span>{new Date(invoice.issued_at).toLocaleDateString('es-VE')}</span>
            </div>
            <div className="inv-meta-row">
              <span>Estado:</span>
              <span className="status-badge" style={{ background: `${statusColor}22`, color: statusColor }}>
                {INVOICE_STATUS_LABELS[invoice.status]}
              </span>
            </div>
            {invoice.request_id && (
              <div className="inv-meta-row">
                <span>Solicitud #:</span>
                <span>{invoice.request_id}</span>
              </div>
            )}
          </div>
        </div>

        <hr className="inv-divider" />

        {/* Client */}
        <div className="inv-parties">
          <div className="inv-party">
            <div className="inv-party-label">FACTURADO A</div>
            <div className="inv-party-name">{invoice.client_name}</div>
            <div className="inv-party-info">{invoice.client_email}</div>
            {invoice.client_phone && <div className="inv-party-info">{invoice.client_phone}</div>}
            {invoice.client_address && <div className="inv-party-info">{invoice.client_address}</div>}
          </div>
          <div className="inv-party">
            <div className="inv-party-label">PROVEEDOR</div>
            <div className="inv-party-name">ProverClean C.A.</div>
            <div className="inv-party-info">admin@proverclean.com</div>
            <div className="inv-party-info">Venezuela</div>
          </div>
        </div>

        {/* Items table */}
        <table className="inv-table">
          <thead>
            <tr>
              <th style={{ width: '50%' }}>Descripción</th>
              <th style={{ textAlign: 'center' }}>Cant.</th>
              <th style={{ textAlign: 'right' }}>P. Unit (USD)</th>
              <th style={{ textAlign: 'right' }}>Total (USD)</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, i) => (
              <tr key={i}>
                <td>{item.name}</td>
                <td style={{ textAlign: 'center' }}>{item.qty}</td>
                <td style={{ textAlign: 'right' }}>${fmt(item.unit_price_usd, 'en-US')}</td>
                <td style={{ textAlign: 'right' }}>${fmt(item.total_usd, 'en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="inv-summary">
          <div className="inv-summary-row">
            <span>Subtotal</span>
            <span>${fmt(invoice.subtotal_usd, 'en-US')}</span>
          </div>
          <div className="inv-summary-row">
            <span>IVA ({Math.round(invoice.tax_rate * 100)}%)</span>
            <span>${fmt(invoice.tax_amount_usd, 'en-US')}</span>
          </div>
          <div className="inv-summary-row total-usd">
            <span>TOTAL USD</span>
            <span>${fmt(invoice.total_usd, 'en-US')}</span>
          </div>
          <div className="inv-rate-note">
            Tasa BCV aplicada: 1 USD = Bs. {fmt(invoice.exchange_rate, 'es-VE')}
          </div>
          <div className="inv-summary-row total-bs">
            <span>TOTAL Bs.</span>
            <span>Bs. {fmt(invoice.total_bs, 'es-VE')}</span>
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="inv-notes">
            <div className="inv-notes-label">Notas:</div>
            <div>{invoice.notes}</div>
          </div>
        )}

        <div className="inv-footer">
          Gracias por confiar en ProverClean · Esta es una factura simulada para registro interno.
        </div>
      </div>
    </div>
  );
}
