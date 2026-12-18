import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.ts';

function isSqliteError(err: unknown): err is { code?: string; message?: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code?: unknown }).code === 'string'
  );
}

// Markazlashgan xato boshqaruvchisi: barcha xatolar { error: { code, message } } formatida qaytadi
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // 1. Boshqariladigan AppError (400, 401, 403, 404, 409, 500)
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  // 2. Noto'g'ri JSON body (express.json SyntaxError) -> 400
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'So‘rov tanasi yaroqli JSON formatida emas',
      },
    });
    return;
  }

  // 3. Zod validatsiya xatosi -> 400
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message ?? 'Yaroqsiz kiruvchi maʼlumotlar',
      },
    });
    return;
  }

  // 4. SQLite cheklov xatolari
  if (isSqliteError(err)) {
    if (
      err.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
      err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY'
    ) {
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Ushbu maʼlumot allaqachon mavjud',
        },
      });
      return;
    }

    if (
      err.code === 'SQLITE_CONSTRAINT_CHECK' ||
      err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
      err.code === 'SQLITE_CONSTRAINT_NOTNULL'
    ) {
      res.status(400).json({
        error: {
          code: 'BAD_REQUEST',
          message: 'Maʼlumotlar bazasi cheklovlariga mos kelmaydi',
        },
      });
      return;
    }
  }

  // 5. Kutilmagan server xatolari -> 500
  if (process.env.NODE_ENV !== 'test') {
    console.error('Server ichki xatosi:', err);
  }
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Serverda ichki xatolik yuz berdi',
    },
  });
}

// Topilmagan API marshrutlari uchun 404 ishlovchisi
export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'So‘ralgan API manzili topilmadi',
    },
  });
}
