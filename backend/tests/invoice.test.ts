/**
 * Invoice PDF tests
 *
 * Strategy: unit-test `buildInvoicePdf` (the pure PDF builder) directly by
 * mocking prisma and capturing the PDFDocument stream bytes via PassThrough.
 * `streamInvoicePdf` (the HTTP helper) is covered via its header contract test
 * using a minimal mock Response object — the pipe target for that test is a
 * PassThrough that implements the Writable interface properly.
 *
 * No real DB connection is required. All tests run fully in-process.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PassThrough } from 'node:stream';
import type { Response } from 'express';

// ── Mock prisma BEFORE importing the services ─────────────────────────────
vi.mock('../src/config/prisma.js', () => ({
  prisma: {
    challan: { findUnique: vi.fn() },
  },
}));

import { prisma } from '../src/config/prisma.js';
import { buildInvoicePdf, streamInvoicePdf } from '../src/services/invoice.service.js';
import { AppError } from '../src/utils/http.js';

// ── Helpers ───────────────────────────────────────────────────────────────

/** Drain a PDFDocument stream into a Buffer */
function drainDoc(doc: import('pdfkit')): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pass = new PassThrough();
    const chunks: Buffer[] = [];
    pass.on('data', (c: Buffer) => chunks.push(c));
    pass.on('end', () => resolve(Buffer.concat(chunks)));
    pass.on('error', reject);
    doc.pipe(pass);
    // doc.end() was already called inside buildInvoicePdf
  });
}

/**
 * PDFKit encodes text inside TJ operators as hex strings like <48656c6c6f>.
 * Kerning splits words into multiple chunks. This helper decodes all hex TJ
 * content and normalises whitespace so assertions like "contains X" work
 * regardless of how PDFKit split the string.
 */
function decodePdfText(buf: Buffer): string {
  const raw = buf.toString('latin1');
  const decoded: string[] = [];
  const hexRe = /<([0-9a-fA-F]+)>/g;
  let m: RegExpExecArray | null;
  while ((m = hexRe.exec(raw)) !== null) {
    const hex = m[1];
    if (hex.length % 2 === 0) {
      try {
        decoded.push(Buffer.from(hex, 'hex').toString('latin1'));
      } catch {
        // skip malformed
      }
    }
  }
  // Join and collapse all whitespace runs so kerning-split words can be matched
  return decoded.join('').replace(/\s+/g, ' ');
}

/** Normalise a search string the same way decodePdfText normalises the PDF */
function normStr(s: string): string {
  return s.replace(/\s+/g, ' ');
}

// ── Fixtures ──────────────────────────────────────────────────────────────

const CONFIRMED_CHALLAN = {
  id: 'challan-confirmed-001',
  challanNumber: 'CH-00001',
  status: 'CONFIRMED',
  totalQuantity: 7,
  createdAt: new Date('2026-08-10T10:00:00.000Z'),
  customer: {
    id: 'cust-001',
    name: 'Ravi Kumar',
    businessName: 'Ravi Wholesale Traders',
    mobile: '9876543210',
    email: 'ravi@example.com',
    gstNumber: '29ABCDE1234F1Z5',
    address: '42 MG Road, Bengaluru',
  },
  createdBy: { name: 'System Administrator' },
  items: [
    {
      id: 'item-001',
      productId: 'prod-001',
      productNameSnapshot: 'Wireless Mouse Pro',
      skuSnapshot: 'WM-PRO-001',
      unitPriceSnapshot: '899.00',
      quantity: 3,
    },
    {
      id: 'item-002',
      productId: 'prod-002',
      productNameSnapshot: 'USB-C Hub 7-Port',
      skuSnapshot: 'USB-HUB-7P',
      unitPriceSnapshot: '1299.00',
      quantity: 4,
    },
  ],
};

const DRAFT_CHALLAN     = { ...CONFIRMED_CHALLAN, id: 'challan-draft-001',     status: 'DRAFT'     };
const CANCELLED_CHALLAN = { ...CONFIRMED_CHALLAN, id: 'challan-cancelled-001', status: 'CANCELLED' };

// ── Tests ─────────────────────────────────────────────────────────────────

describe('Invoice PDF — buildInvoicePdf()', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  // 1. Happy path — returns a doc and filename
  it('generates a PDF buffer for a CONFIRMED challan', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const { doc } = await buildInvoicePdf(CONFIRMED_CHALLAN.id);
    const buf = await drainDoc(doc);

    // PDF magic bytes: %PDF
    expect(buf.slice(0, 4).toString('ascii')).toBe('%PDF');
    expect(buf.length).toBeGreaterThan(500);
  });

  // 2. Filename contains the challan number
  it('returns the correct filename', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const { filename } = await buildInvoicePdf(CONFIRMED_CHALLAN.id);

    expect(filename).toBe(`Invoice-${CONFIRMED_CHALLAN.challanNumber}.pdf`);
  });

  // 3. DRAFT → 409 INVALID_STATE
  it('throws 409 INVALID_STATE for a DRAFT challan', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(DRAFT_CHALLAN as any);

    await expect(buildInvoicePdf(DRAFT_CHALLAN.id)).rejects.toMatchObject({
      status: 409,
      code:   'INVALID_STATE',
    });
  });

  // 4. CANCELLED → 409 INVALID_STATE
  it('throws 409 INVALID_STATE for a CANCELLED challan', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CANCELLED_CHALLAN as any);

    await expect(buildInvoicePdf(CANCELLED_CHALLAN.id)).rejects.toMatchObject({
      status: 409,
      code:   'INVALID_STATE',
    });
  });

  // 5. Non-existent → 404 NOT_FOUND
  it('throws 404 NOT_FOUND when challan does not exist', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(null);

    await expect(buildInvoicePdf('no-such-id')).rejects.toMatchObject({
      status: 404,
      code:   'NOT_FOUND',
    });
  });

  // 6. READ-ONLY — no mutating prisma methods called
  it('does not call any DB write operations', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const { doc } = await buildInvoicePdf(CONFIRMED_CHALLAN.id);
    await drainDoc(doc);

    const p = prisma as any;
    // Only findUnique (read) should exist in the mock — no update/create/delete
    expect(p.challan.update).toBeUndefined();
    expect(p.stockMovement).toBeUndefined();
    expect(p.product).toBeUndefined();
  });

  // 7. Idempotent — calling twice does not cause extra DB writes
  it('generates invoice twice without any DB side effects', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const r1 = await buildInvoicePdf(CONFIRMED_CHALLAN.id);
    await drainDoc(r1.doc);

    const r2 = await buildInvoicePdf(CONFIRMED_CHALLAN.id);
    await drainDoc(r2.doc);

    // findUnique called exactly twice — once per invocation
    expect(prisma.challan.findUnique).toHaveBeenCalledTimes(2);
    // No write methods exist on the mock at all
    expect((prisma as any).challan.update).toBeUndefined();
  });

  // 8. Snapshot product name embedded in PDF bytes
  it('includes snapshot product name in the generated PDF', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const { doc } = await buildInvoicePdf(CONFIRMED_CHALLAN.id);
    const buf = await drainDoc(doc);
    const text = decodePdfText(buf);

    expect(text).toContain(normStr('Wireless Mouse Pro'));
    expect(text).toContain(normStr('USB-C Hub 7-Port'));
  });

  // 9. Snapshot SKU embedded in PDF bytes
  it('includes snapshot SKU in the generated PDF', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const { doc } = await buildInvoicePdf(CONFIRMED_CHALLAN.id);
    const buf = await drainDoc(doc);
    const text = decodePdfText(buf);

    expect(text).toContain(normStr('WM-PRO-001'));
    expect(text).toContain(normStr('USB-HUB-7P'));
  });

  // 10. Challan number and customer business name in PDF
  it('includes challan number and customer business name in the PDF', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const { doc } = await buildInvoicePdf(CONFIRMED_CHALLAN.id);
    const buf = await drainDoc(doc);
    const text = decodePdfText(buf);

    expect(text).toContain(normStr('CH-00001'));
    expect(text).toContain(normStr('Ravi Wholesale Traders'));
  });
});

// ── streamInvoicePdf — HTTP header contract ───────────────────────────────

describe('Invoice PDF — streamInvoicePdf() HTTP headers', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  /** Build a minimal mock Response backed by a real PassThrough stream */
  function mockRes(): Response {
    const pass = new PassThrough();
    pass.resume(); // drain so the stream doesn't back-pressure
    const headers: Record<string, string> = {};
    const setHeader = vi.fn((k: string, v: string) => { headers[k] = v; });
    const getHeader = vi.fn((k: string) => headers[k]);
    // Spread all PassThrough methods onto the mock so PDFKit's pipe() works fully
    const res = Object.assign(pass, { setHeader, getHeader });
    return res as unknown as Response;
  }

  it('sets Content-Type to application/pdf', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const res = mockRes();
    await streamInvoicePdf(CONFIRMED_CHALLAN.id, res);

    expect((res.setHeader as ReturnType<typeof vi.fn>).mock.calls).toContainEqual(
      ['Content-Type', 'application/pdf']
    );
  });

  it('sets Content-Disposition with the correct filename', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(CONFIRMED_CHALLAN as any);

    const res = mockRes();
    await streamInvoicePdf(CONFIRMED_CHALLAN.id, res);

    expect((res.setHeader as ReturnType<typeof vi.fn>).mock.calls).toContainEqual(
      ['Content-Disposition', `attachment; filename="Invoice-${CONFIRMED_CHALLAN.challanNumber}.pdf"`]
    );
  });

  it('throws 409 before setting any headers for a DRAFT challan', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(DRAFT_CHALLAN as any);

    const res = mockRes();
    await expect(streamInvoicePdf(DRAFT_CHALLAN.id, res)).rejects.toMatchObject({
      status: 409,
      code:   'INVALID_STATE',
    });
    // Headers must not have been set
    expect((res.setHeader as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(0);
  });
});

// ── AppError contract ─────────────────────────────────────────────────────

describe('Invoice PDF — AppError contract', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('throws an AppError instance (not a plain Error) for DRAFT', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(DRAFT_CHALLAN as any);
    await expect(buildInvoicePdf(DRAFT_CHALLAN.id)).rejects.toBeInstanceOf(AppError);
  });

  it('throws an AppError instance (not a plain Error) for missing challan', async () => {
    vi.mocked(prisma.challan.findUnique).mockResolvedValue(null);
    await expect(buildInvoicePdf('no-such')).rejects.toBeInstanceOf(AppError);
  });
});
