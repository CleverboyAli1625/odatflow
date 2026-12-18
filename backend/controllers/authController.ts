import type { NextFunction, Request, Response } from 'express';
import type { SqliteDB } from '../db.ts';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware.ts';
import * as authService from '../services/authService.ts';
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validation.ts';

const REFRESH_COOKIE_NAME = 'odatflow_refresh';

function isSecureRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0]?.trim().toLowerCase() === 'https';
  }
  return false;
}

function setRefreshCookie(req: Request, res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function createAuthController(db: SqliteDB) {
  return {
    // POST /api/auth/register — yangi foydalanuvchi ro'yxatdan o'tishi
    register(req: Request, res: Response, next: NextFunction): void {
      try {
        const data = registerSchema.parse(req.body ?? {});
        const result = authService.registerUser(db, data);
        setRefreshCookie(req, res, result.refreshToken);
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },

    // POST /api/auth/login — email va parol bilan kirish
    login(req: Request, res: Response, next: NextFunction): void {
      try {
        const data = loginSchema.parse(req.body ?? {});
        const result = authService.loginUser(db, data);
        setRefreshCookie(req, res, result.refreshToken);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },

    // POST /api/auth/demo — demo talaba hisobiga kirish
    demo(req: Request, res: Response, next: NextFunction): void {
      try {
        const result = authService.loginDemoAccount(db);
        setRefreshCookie(req, res, result.refreshToken);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },

    // POST /api/auth/refresh — refresh token rotatsiyasi
    refresh(req: Request, res: Response, next: NextFunction): void {
      try {
        const rawToken =
          (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
          (typeof req.body?.refreshToken === 'string'
            ? req.body.refreshToken
            : '');
        const result = authService.rotateRefreshToken(db, rawToken);
        setRefreshCookie(req, res, result.refreshToken);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },

    // POST /api/auth/logout — refresh tokenni bekor qilish
    logout(req: Request, res: Response, next: NextFunction): void {
      try {
        const rawToken =
          (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
          (typeof req.body?.refreshToken === 'string'
            ? req.body.refreshToken
            : undefined);
        authService.revokeRefreshToken(db, rawToken);
        res.clearCookie(REFRESH_COOKIE_NAME, {
          httpOnly: true,
          sameSite: 'lax',
          secure: isSecureRequest(req),
          path: '/api/auth',
        });
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },

    // GET /api/auth/me — joriy foydalanuvchi profili
    me(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
      try {
        const user = authService.getUserById(db, req.userId!);
        res.json({ user });
      } catch (err) {
        next(err);
      }
    },

    // PUT /api/auth/me — ism va kunlik eslatma sozlamalarini yangilash
    updateMe(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
      try {
        const data = updateProfileSchema.parse(req.body ?? {});
        const user = authService.updateUserProfile(db, req.userId!, data);
        res.json({ user });
      } catch (err) {
        next(err);
      }
    },
  };
}
