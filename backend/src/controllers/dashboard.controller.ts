import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { ok } from '../utils/http.js';
export async function getDashboard(_req: Request, res: Response) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [
    totalCustomers,
    totalProducts,
    products,
    todayChallans,
    recentChallans,
    upcomingFollowUps,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.product.count(),
    prisma.product.findMany(),
    prisma.challan.count({ where: { createdAt: { gte: today } } }),
    prisma.challan.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { customer: true, createdBy: { select: { name: true } } },
    }),
    prisma.followUp.findMany({
      take: 5,
      where: { followUpDate: { gte: today } },
      orderBy: { followUpDate: 'asc' },
      include: { customer: true },
    }),
  ]);
  return ok(res, {
    totalCustomers,
    totalProducts,
    lowStockProducts: products.filter((product) => product.currentStock <= product.minimumStock),
    todayChallans,
    recentChallans,
    upcomingFollowUps,
  });
}
