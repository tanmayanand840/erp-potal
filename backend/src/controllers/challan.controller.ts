import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AppError, ok } from '../utils/http.js';
import { challanSchema, id } from '../validators/index.js';
import { cancelChallan, confirmChallan, createChallan } from '../services/challan.service.js';
import { streamInvoicePdf } from '../services/invoice.service.js';
export async function listChallans(req: Request, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1),
    limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const [data, total] = await Promise.all([
    prisma.challan.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { customer: true, createdBy: { select: { name: true } } },
    }),
    prisma.challan.count(),
  ]);
  return ok(res, { data, page, limit, total, totalPages: Math.ceil(total / limit) });
}
export async function create(req: Request, res: Response) {
  return ok(res, await createChallan(challanSchema.parse(req.body), req.user!.id), 201);
}
export async function getChallan(req: Request, res: Response) {
  const challan = await prisma.challan.findUnique({
    where: { id: id.parse(req.params.id) },
    include: { customer: true, createdBy: { select: { name: true } }, items: true },
  });
  if (!challan) throw new AppError(404, 'Challan not found', 'NOT_FOUND');
  return ok(res, challan);
}
export async function confirm(req: Request, res: Response) {
  return ok(res, await confirmChallan(id.parse(req.params.id), req.user!.id));
}
export async function cancel(req: Request, res: Response) {
  return ok(res, await cancelChallan(id.parse(req.params.id)));
}

export async function getInvoice(req: Request, res: Response): Promise<void> {
  await streamInvoicePdf(id.parse(req.params.id), res);
}
