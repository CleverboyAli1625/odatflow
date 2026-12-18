import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.ts';
import { verifyAccessToken } from '../services/authService.ts';

export interface AuthenticatedRequest extends Request {
  userId?: number;
  userRole?: 'student' | 'admin';
}

// JWT access token tekshiruvi — har himoyalangan so'rovda userId aniqlanadi
export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Avtorizatsiya tokeni talab qilinadi', 401, 'UNAUTHORIZED'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next(new AppError('Avtorizatsiya tokeni bo‘sh', 401, 'UNAUTHORIZED'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.userId = payload.userId;
    req.userRole = payload.role;
    next();
  } catch (err) {
    next(err);
  }
}

// Rolga asoslangan kirish cheklovi (403 Forbidden)
export function requireRole(role: 'admin') {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.userId) {
      next(new AppError('Avtorizatsiya talab qilinadi', 401, 'UNAUTHORIZED'));
      return;
    }
    if (req.userRole !== role) {
      next(
        new AppError(
          'Ushbu amalni bajarish uchun ruxsatingiz yetarli emas',
          403,
          'FORBIDDEN'
        )
      );
      return;
    }
    next();
  };
}
