import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AppError, ok } from '../utils/http.js';
import { customerSchema, followupSchema, id } from '../validators/index.js';
const pagination = (q: Record<string, unknown>) => ({
  page: Math.max(1, Number(q.page) || 1),
  limit: Math.min(100, Math.max(1, Number(q.limit) || 20)),
});
export async function listCustomers(req: Request, res: Response) {
  const { page, limit } = pagination(req.query as Record<string, unknown>),
    search = String(req.query.search || '');
  const where = {
    AND: [
      search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { businessName: { contains: search, mode: 'insensitive' as const } },
              { mobile: { contains: search } },
              { email: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {},
      req.query.status ? { status: String(req.query.status) as never } : {},
    ],
  };
  const [data, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.customer.count({ where }),
  ]);
  return ok(res, { data, page, limit, total, totalPages: Math.ceil(total / limit) });
}
export async function createCustomer(req: Request, res: Response) {
  return ok(res, await prisma.customer.create({ data: customerSchema.parse(req.body) }), 201);
}
export async function getCustomer(req: Request, res: Response) {
  const customer = await prisma.customer.findUnique({
    where: { id: id.parse(req.params.id) },
    include: {
      followUps: {
        include: { createdBy: { select: { name: true } } },
        orderBy: { followUpDate: 'desc' },
      },
      challans: { take: 10, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!customer) throw new AppError(404, 'Customer not found', 'NOT_FOUND');
  return ok(res, customer);
}
export async function updateCustomer(req: Request, res: Response) {
  return ok(
    res,
    await prisma.customer.update({
      where: { id: id.parse(req.params.id) },
      data: customerSchema.partial().parse(req.body),
    })
  );
}
export async function listFollowUps(req: Request, res: Response) {
  return ok(
    res,
    await prisma.followUp.findMany({
      where: { customerId: id.parse(req.params.id) },
      include: { createdBy: { select: { name: true } } },
      orderBy: { followUpDate: 'desc' },
    })
  );
}
export async function createFollowUp(req: Request, res: Response) {
  return ok(
    res,
    await prisma.followUp.create({
      data: {
        ...followupSchema.parse(req.body),
        customerId: id.parse(req.params.id),
        createdById: req.user!.id,
      },
    }),
    201
  );
}
