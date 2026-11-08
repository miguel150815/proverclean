'use client';

import { useState } from 'react';
import type { Invoice } from '@/lib/types';
import { downloadInvoicePdf } from '@/lib/invoice-pdf';

/**
 * Botón dinámico "Descargar Factura (PDF)" que aparece en el detalle del
 * servicio del cliente una vez que el admin generó y guardó la factura.
 */
export default function InvoiceDownloadButton({ invoice }: { invoice: Invoice }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(false);

  async function handleDownload() {
    setDownloading(true);
    setError(false);
    try {
      await downloadInvoicePdf(invoice);
    } catch {
      setError(true);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div style={{ marginTop: 12 }}>
      <button
        className="btn btn-primary btn-sm"
        onClick={handleDownload}
        disabled={downloading}
      >
        <span className="material-icons" style={{ fontSize: '1rem' }}>
          {downloading ? 'hourglass_top' : 'download'}
        </span>
        {downloading ? 'Generando PDF…' : 'Descargar Factura (PDF)'}
      </button>
      {error && (
        <div style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: 6 }}>
          No se pudo generar el PDF. Intenta de nuevo.
        </div>
      )}
    </div>
  );
}
