/**
 * invoice.service.ts
 *
 * READ-ONLY service — generates a PDF for a CONFIRMED challan.
 * Never writes to the database. Never modifies stock, movements, or challan state.
 *
 * Two exported functions:
 *   buildInvoicePdf  – pure function: fetches data, returns a PDFDocument stream.
 *                      Useful for testing without a real HTTP response.
 *   streamInvoicePdf – thin wrapper used by the Express controller:
 *                      sets headers then pipes the PDFDocument into res.
 */
import PDFDocument from 'pdfkit';
import type { Response } from 'express';
import { ChallanStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/http.js';

// ── helpers ──────────────────────────────────────────────────────────────────

/** Format a number as Indian Rupee string, e.g. ₹1,23,456.00 */
function inr(amount: number): string {
  return (
    '\u20B9' +
    amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function drawHRule(doc: PDFKit.PDFDocument, y: number, color = '#e2e8f0') {
  doc
    .save()
    .moveTo(50, y)
    .lineTo(doc.page.width - 50, y)
    .strokeColor(color)
    .lineWidth(0.5)
    .stroke()
    .restore();
}

// ── types ────────────────────────────────────────────────────────────────────

export interface InvoiceResult {
  /** Ready-to-pipe PDFDocument stream */
  doc: PDFKit.PDFDocument;
  /** Suggested download filename, e.g. "Invoice-CH-00001.pdf" */
  filename: string;
}

// ── core PDF builder ──────────────────────────────────────────────────────────

/**
 * Fetches the challan, validates status is CONFIRMED, then builds and returns
 * the PDFDocument stream.  Purely read-only — zero DB writes.
 */
export async function buildInvoicePdf(challanId: string): Promise<InvoiceResult> {
  // 1. Fetch challan with all required relations
  const challan = await prisma.challan.findUnique({
    where: { id: challanId },
    include: {
      customer: true,
      createdBy: { select: { name: true } },
      items: true,
    },
  });

  if (!challan) {
    throw new AppError(404, 'Challan not found', 'NOT_FOUND');
  }

  // 2. Only CONFIRMED challans may produce an invoice
  if (challan.status !== ChallanStatus.CONFIRMED) {
    throw new AppError(
      409,
      `Invoice can only be generated for CONFIRMED challans. Current status: ${challan.status}`,
      'INVALID_STATE'
    );
  }

  // 3. Compute totals from immutable snapshot fields — never from live product data
  const lineItems = challan.items.map((item) => ({
    name: item.productNameSnapshot,
    sku: item.skuSnapshot,
    unitPrice: Number(item.unitPriceSnapshot),
    quantity: item.quantity,
    amount: Number(item.unitPriceSnapshot) * item.quantity,
  }));

  const totalQuantity = lineItems.reduce((s, i) => s + i.quantity, 0);
  const totalAmount = lineItems.reduce((s, i) => s + i.amount, 0);

  // 4. Build PDF — purely presentational, zero side effects
  const doc = new PDFDocument({ margin: 50, size: 'A4', compress: false });

  const PW = doc.page.width;   // 595
  const LEFT = 50;
  const RIGHT = PW - 50;

  // ── BRAND HEADER ──────────────────────────────────────────────────────────
  doc.rect(0, 0, PW, 90).fill('#4f46e5');

  doc
    .font('Helvetica-Bold')
    .fontSize(22)
    .fillColor('#ffffff')
    .text('OpsFlow ERP', LEFT, 24);

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#c7d2fe')
    .text('Wholesale & Distribution Operations', LEFT, 50);

  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#ffffff')
    .text('SALES INVOICE', LEFT, 24, { align: 'right', width: RIGHT - LEFT });

  doc
    .font('Helvetica-Bold')
    .fontSize(16)
    .fillColor('#e0e7ff')
    .text(challan.challanNumber, LEFT, 40, { align: 'right', width: RIGHT - LEFT });

  doc.y = 110;

  // ── BILL TO / INVOICE META (two-column) ───────────────────────────────────
  const COL2_X = 350;
  const startY = doc.y;

  doc
    .font('Helvetica-Bold')
    .fontSize(7)
    .fillColor('#6366f1')
    .text('BILL TO', LEFT, startY, { characterSpacing: 1.2 });

  let ly = startY + 14;
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(challan.customer.businessName, LEFT, ly);
  ly += 16;
  doc.font('Helvetica').fontSize(9).fillColor('#334155').text(challan.customer.name, LEFT, ly);
  ly += 13;

  if (challan.customer.mobile) {
    doc.text(`Mobile: ${challan.customer.mobile}`, LEFT, ly); ly += 13;
  }
  if (challan.customer.email) {
    doc.text(`Email: ${challan.customer.email}`, LEFT, ly); ly += 13;
  }
  if (challan.customer.gstNumber) {
    doc.font('Helvetica-Bold').text(`GST: ${challan.customer.gstNumber}`, LEFT, ly);
    doc.font('Helvetica'); ly += 13;
  }
  if (challan.customer.address) {
    doc.text(challan.customer.address, LEFT, ly, { width: 250 });
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(7)
    .fillColor('#6366f1')
    .text('INVOICE DETAILS', COL2_X, startY, { characterSpacing: 1.2 });

  const metaRows: [string, string][] = [
    ['Invoice No.',  challan.challanNumber],
    ['Date',         new Date(challan.createdAt).toLocaleDateString('en-IN', {
                       day: 'numeric', month: 'long', year: 'numeric',
                     })],
    ['Created By',   challan.createdBy.name],
    ['Status',       challan.status],
    ['Items',        String(lineItems.length)],
  ];

  let ry = startY + 14;
  for (const [label, value] of metaRows) {
    doc.font('Helvetica').fontSize(8.5).fillColor('#64748b').text(label, COL2_X, ry, { width: 90 });
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#0f172a').text(value, COL2_X + 80, ry, { width: 145 });
    ry += 14;
  }

  doc.y = Math.max(ly, ry) + 20;
  drawHRule(doc, doc.y);
  doc.y += 14;

  // ── ITEMS TABLE ───────────────────────────────────────────────────────────
  doc
    .font('Helvetica-Bold')
    .fontSize(7)
    .fillColor('#6366f1')
    .text('ITEMS', LEFT, doc.y, { characterSpacing: 1.2 });
  doc.y += 10;

  const COL = {
    no:    LEFT,
    name:  LEFT + 22,
    sku:   LEFT + 205,
    qty:   LEFT + 295,
    price: LEFT + 340,
    amt:   LEFT + 395,
  };

  const headerY = doc.y;
  doc.rect(LEFT, headerY, RIGHT - LEFT, 20).fill('#f1f5f9');

  doc.font('Helvetica-Bold').fontSize(8).fillColor('#475569');
  doc.text('#',          COL.no,    headerY + 6, { width: 18,  align: 'right' });
  doc.text('Product',    COL.name,  headerY + 6, { width: 175 });
  doc.text('SKU',        COL.sku,   headerY + 6, { width: 85  });
  doc.text('Qty',        COL.qty,   headerY + 6, { width: 40,  align: 'right' });
  doc.text('Unit Price', COL.price, headerY + 6, { width: 50,  align: 'right' });
  doc.text('Amount',     COL.amt,   headerY + 6, { width: RIGHT - COL.amt, align: 'right' });

  doc.y = headerY + 20;

  lineItems.forEach((item, idx) => {
    const rowY = doc.y;
    if (idx % 2 === 1) doc.rect(LEFT, rowY, RIGHT - LEFT, 18).fill('#f8fafc');

    doc.font('Helvetica').fontSize(8.5).fillColor('#0f172a');
    doc.text(String(idx + 1),       COL.no,    rowY + 4, { width: 18,  align: 'right' });
    doc.text(item.name,             COL.name,  rowY + 4, { width: 175 });
    doc.font('Courier').fontSize(7.5).fillColor('#64748b');
    doc.text(item.sku,              COL.sku,   rowY + 4, { width: 85  });
    doc.font('Helvetica').fontSize(8.5).fillColor('#0f172a');
    doc.text(String(item.quantity), COL.qty,   rowY + 4, { width: 40,  align: 'right' });
    doc.text(inr(item.unitPrice),   COL.price, rowY + 4, { width: 50,  align: 'right' });
    doc.font('Helvetica-Bold');
    doc.text(inr(item.amount),      COL.amt,   rowY + 4, { width: RIGHT - COL.amt, align: 'right' });

    doc.y = rowY + 18;
    drawHRule(doc, doc.y, '#f1f5f9');
  });

  doc.y += 4;
  drawHRule(doc, doc.y);
  doc.y += 8;

  // ── TOTALS ────────────────────────────────────────────────────────────────
  const totalsX = COL.qty;
  const totalsWidth = RIGHT - totalsX;

  doc.font('Helvetica').fontSize(9).fillColor('#64748b')
     .text('Total Quantity:', totalsX, doc.y, { width: totalsWidth - 80, align: 'left' });
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a')
     .text(`${totalQuantity} units`, totalsX, doc.y, { width: totalsWidth, align: 'right' });
  doc.y += 14;

  const totalRowY = doc.y;
  doc.rect(totalsX - 8, totalRowY - 4, totalsWidth + 8, 24).fill('#eef2ff');
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#4f46e5')
     .text('Total Amount:', totalsX, totalRowY + 3, { width: totalsWidth - 100, align: 'left' });
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#1e1b4b')
     .text(inr(totalAmount), totalsX, totalRowY + 3, { width: totalsWidth, align: 'right' });
  doc.y = totalRowY + 28;

  // ── FOOTER ────────────────────────────────────────────────────────────────
  const footerY = doc.page.height - 70;
  drawHRule(doc, footerY);

  doc.font('Helvetica').fontSize(7.5).fillColor('#94a3b8')
     .text(
       'Generated from a confirmed Sales Challan. Product details reflect prices at the time of challan creation.',
       LEFT, footerY + 10, { align: 'center', width: RIGHT - LEFT }
     );

  doc.fontSize(7).fillColor('#cbd5e1')
     .text(
       `OpsFlow ERP  ·  Generated on ${new Date().toLocaleString('en-IN')}`,
       LEFT, footerY + 26, { align: 'center', width: RIGHT - LEFT }
     );

  doc.end();

  return { doc, filename: `Invoice-${challan.challanNumber}.pdf` };
}

// ── HTTP controller helper ────────────────────────────────────────────────────

/**
 * Sets the correct HTTP headers and pipes the PDF into the Express response.
 * Used exclusively by the Express controller — never called from tests.
 */
export async function streamInvoicePdf(challanId: string, res: Response): Promise<void> {
  const { doc, filename } = await buildInvoicePdf(challanId);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  doc.pipe(res);
}
