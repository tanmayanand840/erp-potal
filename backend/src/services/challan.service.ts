import { ChallanStatus, MovementType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/http.js';
type Input = { customerId: string; items: { productId: string; quantity: number }[] };
export async function createChallan(input: Input, userId: string) {
  const unique = new Set(input.items.map((i) => i.productId));
  if (unique.size !== input.items.length)
    throw new AppError(422, 'A product can only appear once', 'DUPLICATE_ITEM');
  const products = await prisma.product.findMany({ where: { id: { in: [...unique] } } });
  if (products.length !== unique.size)
    throw new AppError(404, 'One or more products were not found', 'PRODUCT_NOT_FOUND');
  const last = await prisma.challan.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { challanNumber: true },
  });
  const seq = (Number(last?.challanNumber.replace('CH-', '')) || 0) + 1;
  return prisma.challan.create({
    data: {
      challanNumber: `CH-${String(seq).padStart(5, '0')}`,
      customerId: input.customerId,
      createdById: userId,
      totalQuantity: input.items.reduce((n, i) => n + i.quantity, 0),
      items: {
        create: input.items.map((i) => {
          const p = products.find((x) => x.id === i.productId)!;
          return {
            productId: i.productId,
            quantity: i.quantity,
            productNameSnapshot: p.name,
            skuSnapshot: p.sku,
            unitPriceSnapshot: p.unitPrice,
          };
        }),
      },
    },
    include: { customer: true, items: true },
  });
}
export async function confirmChallan(id: string, userId: string) {
  return prisma.$transaction(
    async (tx) => {
      const challan = await tx.challan.findUnique({ where: { id }, include: { items: true } });
      if (!challan) throw new AppError(404, 'Challan not found', 'NOT_FOUND');
      if (challan.status !== ChallanStatus.DRAFT)
        throw new AppError(409, 'Only draft challans can be confirmed', 'INVALID_STATE');
      const products = await tx.product.findMany({
        where: { id: { in: challan.items.map((i) => i.productId) } },
      });
      for (const item of challan.items) {
        const p = products.find((x) => x.id === item.productId);
        if (!p || p.currentStock < item.quantity)
          throw new AppError(
            409,
            `Insufficient stock for ${item.productNameSnapshot}`,
            'INSUFFICIENT_STOCK'
          );
      }
      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { decrement: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            type: MovementType.OUT,
            reason: `Sales Challan ${challan.challanNumber}`,
            createdById: userId,
          },
        });
      }
      return tx.challan.update({
        where: { id },
        data: { status: ChallanStatus.CONFIRMED },
        include: { customer: true, items: true },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}
export async function cancelChallan(id: string) {
  const c = await prisma.challan.findUnique({ where: { id } });
  if (!c) throw new AppError(404, 'Challan not found', 'NOT_FOUND');
  if (c.status !== ChallanStatus.DRAFT)
    throw new AppError(409, 'Only draft challans can be cancelled', 'INVALID_STATE');
  return prisma.challan.update({ where: { id }, data: { status: ChallanStatus.CANCELLED } });
}
