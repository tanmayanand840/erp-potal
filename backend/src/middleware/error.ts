import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/http.js';
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError)
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      errors: err.flatten(),
    });
  if (err instanceof AppError)
    return res.status(err.status).json({ success: false, message: err.message, code: err.code });
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')
    return res
      .status(409)
      .json({ success: false, message: 'A unique value already exists', code: 'CONFLICT' });
  console.error(err);
  return res
    .status(500)
    .json({ success: false, message: 'Internal server error', code: 'INTERNAL_ERROR' });
}
