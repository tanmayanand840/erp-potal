import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { AppError } from '../utils/http.js';
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) throw new Error();
    req.user = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
      role: Role;
      email: string;
    };
    next();
  } catch {
    next(new AppError(401, 'Authentication required', 'UNAUTHENTICATED'));
  }
}
export const allow =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) =>
    !req.user || !roles.includes(req.user.role)
      ? next(new AppError(403, 'You do not have permission for this action', 'FORBIDDEN'))
      : next();
