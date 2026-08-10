import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { ok } from '../utils/http.js';
export async function getInventory(_req: Request, res: Response) {
  const products = await prisma.product.findMany({ orderBy: { name: 'asc' } });
  return ok(
    res,
    products.map((product) => ({
      ...product,
      status: product.currentStock <= product.minimumStock ? 'LOW_STOCK' : 'IN_STOCK',
    }))
  );
}
export async function listMovements(req: Request, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1),
    limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const [data, total] = await Promise.all([
    prisma.stockMovement.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true, sku: true } },
        createdBy: { select: { name: true } },
      },
    }),
    prisma.stockMovement.count(),
  ]);
  return ok(res, { data, page, limit, total, totalPages: Math.ceil(total / limit) });
}
