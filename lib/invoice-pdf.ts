/**
 * Generación de la factura en PDF (cliente-side, jsPDF).
 * Comparte el mismo diseño con la vista de detalle de factura.
 */
import type { Invoice } from '@/lib/types';
import { INVOICE_STATUS_LABELS } from '@/lib/types';

function fmtUsd(n: number): string {
  return `${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function fmtBs(n: number): string {
  return `${n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const GREEN: [number, number, number] = [108, 179, 63];   // #6CB33F
const DARK: [number, number, number]  = [30, 41, 59];     // slate-900
const SUB: [number, number, number]   = [100, 116, 139];  // slate-500
const LINE: [number, number, number]  = [226, 232, 240];  // slate-200
const HEADBG: [number, number, number] = [241, 245, 249]; // slate-100

/**
 * Descarga la factura como PDF con el nombre: Factura_PCL-000001.pdf
 */
export async function downloadInvoicePdf(invoice: Invoice): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  const W = doc.internal.pageSize.getWidth();
  const M = 48;                       // margen horizontal
  const RX = W - M;                   // borde derecho
  let y = 56;

  // ── Encabezado de marca ───────────────────────────────────────────────────
  doc.setFillColor(...GREEN);
  doc.rect(M, y - 10, 6, 34, 'F');

  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('Prover', M + 16, y + 12);
  doc.setTextColor(...GREEN);
  doc.text('Clean', M + 16 + doc.getTextWidth('Prover'), y + 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SUB);
  doc.text('Servicios de Limpieza Profesional · ProverClean C.A.', M + 16, y + 26);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...DARK);
  doc.text(invoice.invoice_number, RX, y + 4, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SUB);
  doc.text(`Emitida: ${new Date(invoice.issued_at).toLocaleDateString('es-VE')}`, RX, y + 18, { align: 'right' });
  doc.text(`Estado: ${INVOICE_STATUS_LABELS[invoice.status]}`, RX, y + 31, { align: 'right' });

  y += 56;
  doc.setDrawColor(...LINE);
  doc.setLineWidth(1);
  doc.line(M, y, RX, y);

  // ── Partes (Facturado a / Proveedor) ──────────────────────────────────────
  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...SUB);
  doc.text('FACTURADO A', M, y);
  doc.text('PROVEEDOR', W / 2 + 12, y);

  y += 16;
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.text(invoice.client_name, M, y);
  doc.text('ProverClean C.A.', W / 2 + 12, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SUB);
  const clientLines: string[] = [invoice.client_email];
  if (invoice.client_phone) clientLines.push(invoice.client_phone);
  if (invoice.client_address) clientLines.push(invoice.client_address);
  let yLeft = y + 14;
  for (const line of clientLines) {
    doc.text(doc.splitTextToSize(line, W / 2 - M - 12) as string[], M, yLeft);
    yLeft += 12;
  }
  doc.text('admin@proverclean.com', W / 2 + 12, y + 14);
  doc.text('Venezuela', W / 2 + 12, y + 26);

  if (invoice.request_id) {
    doc.text(`Solicitud N°: ${invoice.request_id}`, RX, y, { align: 'right' });
  }
  y = Math.max(yLeft, y + 38) + 10;

  // ── Tabla de ítems ────────────────────────────────────────────────────────
  const colQty  = M + W / 2 - 130;
  const colUnit = M + W / 2 + 30;
  const colTot  = RX;
  const descMax = colQty - M - 24;

  doc.setFillColor(...HEADBG);
  doc.rect(M, y - 6, W - M * 2, 20, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...DARK);
  doc.text('Descripción', M + 8, y + 8);
  doc.text('Cant.', colQty, y + 8, { align: 'right' });
  doc.text('P. Unit (USD)', colUnit, y + 8, { align: 'right' });
  doc.text('Total (USD)', colTot, y + 8, { align: 'right' });
  y += 26;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const pageBottom = doc.internal.pageSize.getHeight() - 150;
  for (const item of invoice.items) {
    const nameLines = doc.splitTextToSize(item.name || '—', descMax) as string[];
    const rowH = Math.max(14, nameLines.length * 12 + 2);

    // Salto de página si la fila no cabe
    if (y + rowH > pageBottom) {
      doc.addPage();
      y = 64;
    }

    doc.setTextColor(...DARK);
    doc.text(nameLines, M, y);
    doc.text(String(item.qty), colQty, y, { align: 'right' });
    doc.text(fmtUsd(item.unit_price_usd), colUnit, y, { align: 'right' });
    doc.text(fmtUsd(item.total_usd), colTot, y, { align: 'right' });
    y += rowH;
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    doc.line(M, y - 10, RX, y - 10);
  }

  // ── Totales ───────────────────────────────────────────────────────────────
  y += 16;
  const labelX = RX - 150;
  const row = (label: string, value: string, bold = false, emphasized = false) => {
    if (y > doc.internal.pageSize.getHeight() - 90) {
      doc.addPage();
      y = 64;
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(emphasized ? 12 : 9.5);
    doc.setTextColor(...(emphasized ? DARK : SUB));
    doc.text(label, labelX, y);
    doc.setTextColor(...(bold ? DARK : SUB));
    doc.text(value, RX, y, { align: 'right' });
    y += emphasized ? 20 : 14;
  };

  row('Subtotal', `$${fmtUsd(invoice.subtotal_usd)}`);
  row(`IVA (${Math.round(invoice.tax_rate * 100)}%)`, `$${fmtUsd(invoice.tax_amount_usd)}`);
  row('TOTAL USD', `$${fmtUsd(invoice.total_usd)}`, true, true);
  y += 2;
  row('Tasa BCV aplicada', `1 USD = Bs. ${fmtBs(invoice.exchange_rate)}`);
  row('TOTAL Bs.', `Bs. ${fmtBs(invoice.total_bs)}`, true, true);

  // ── Notas ─────────────────────────────────────────────────────────────────
  if (invoice.notes) {
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...SUB);
    doc.text('Notas:', M, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...DARK);
    const noteLines = doc.splitTextToSize(invoice.notes, W - M * 2) as string[];
    y += 12;
    for (const line of noteLines) {
      if (y > doc.internal.pageSize.getHeight() - 70) {
        doc.addPage();
        y = 64;
      }
      doc.text(line, M, y);
      y += 12;
    }
  }

  // ── Pie ───────────────────────────────────────────────────────────────────
  const H = doc.internal.pageSize.getHeight();
  doc.setDrawColor(...LINE);
  doc.line(M, H - 56, RX, H - 56);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SUB);
  doc.text('Gracias por confiar en ProverClean · Documento generado automáticamente por la plataforma.', M, H - 40);

  const safeName = invoice.invoice_number.replace(/[^\w.-]+/g, '-');
  doc.save(`Factura_${safeName}.pdf`);
}
