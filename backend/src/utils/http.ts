import type { Response } from 'express';
export const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });
export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'BAD_REQUEST'
  ) {
    super(message);
  }
}
