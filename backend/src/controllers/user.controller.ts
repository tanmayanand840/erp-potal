import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { ok } from '../utils/http.js';
export async function listUsers(_req: Request, res: Response) {
  return ok(
    res,
    await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    })
  );
}
