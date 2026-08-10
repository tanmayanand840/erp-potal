import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AppError, ok } from '../utils/http.js';
import { id, productSchema } from '../validators/index.js';
const pagination = (q: Record<string, unknown>) => ({
  page: Math.max(1, Number(q.page) || 1),
  limit: Math.min(100, Math.max(1, Number(q.limit) || 20)),
});
export async function listProducts(req: Request, res: Response) {
  const { page, limit } = pagination(req.query as Record<string, unknown>),
    search = String(req.query.search || '');
  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { sku: { contains: search, mode: 'insensitive' as const } },
          { category: { contains: search, mode: 'insensitive' as const } },
        ],
      }
    : {};
  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { name: 'asc' },
    }),
    prisma.product.count({ where }),
  ]);
  return ok(res, { data, page, limit, total, totalPages: Math.ceil(total / limit) });
}
export async function createProduct(req: Request, res: Response) {
  return ok(res, await prisma.product.create({ data: productSchema.parse(req.body) }), 201);
}
export async function getProduct(req: Request, res: Response) {
  const product = await prisma.product.findUnique({ where: { id: id.parse(req.params.id) } });
  if (!product) throw new AppError(404, 'Product not found', 'NOT_FOUND');
  return ok(res, product);
}
export async function updateProduct(req: Request, res: Response) {
  return ok(
    res,
    await prisma.product.update({
      where: { id: id.parse(req.params.id) },
      data: productSchema.partial().parse(req.body),
    })
  );
}
