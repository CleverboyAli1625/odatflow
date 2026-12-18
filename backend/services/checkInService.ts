import { Prisma, type CheckIn, type PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError.ts';
import {
  getTashkentDateISO,
  isValidISODate,
} from '../utils/habitStats.ts';

function mapCheckInRow(row: CheckIn) {
  return {
    id: row.id,
    habitId: row.habitId,
    date: row.date,
    status: row.status as 'completed' | 'skipped',
    note: row.note,
    mood: row.mood,
    createdAt: row.createdAt,
  };
}

// Barcha CheckIn o'qish/yozish amallari Prisma orqali bajariladi.
export async function getAllCheckIns(prisma: PrismaClient, userId: number) {
  const rows = await prisma.checkIn.findMany({
    where: { userId },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });
  return rows.map(mapCheckInRow);
}

// Odat egasini tekshirib, faqat shu odatning kunlik belgilarini beradi.
export async function getHabitCheckIns(
  prisma: PrismaClient,
  userId: number,
  habitId: number
) {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    select: { id: true },
  });

  if (!habit) {
    throw new AppError('Odat topilmadi', 404, 'NOT_FOUND');
  }

  const rows = await prisma.checkIn.findMany({
    where: { habitId, userId },
    orderBy: { date: 'desc' },
  });
  return rows.map(mapCheckInRow);
}

// Bir odatga bir kunda faqat bitta belgi qo'yiladi; sana Toshkent vaqti bilan tekshiriladi.
export async function createCheckIn(
  prisma: PrismaClient,
  userId: number,
  habitId: number,
  input: {
    date?: string;
    status?: 'completed' | 'skipped';
    note?: string | null;
    mood?: number | null;
  },
  now: Date = new Date()
) {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    select: { id: true },
  });

  if (!habit) {
    throw new AppError('Odat topilmadi', 404, 'NOT_FOUND');
  }

  const todayTashkentISO = getTashkentDateISO(now);
  const targetDate = input.date ?? todayTashkentISO;

  if (!isValidISODate(targetDate)) {
    throw new AppError(
      'Sana YYYY-MM-DD formatida va haqiqiy kalendar sanasi bo‘lishi kerak',
      400,
      'INVALID_DATE'
    );
  }

  if (targetDate > todayTashkentISO) {
    throw new AppError(
      'Kelajak sanaga check-in qo‘yib bo‘lmaydi',
      400,
      'FUTURE_DATE_NOT_ALLOWED'
    );
  }

  try {
    const created = await prisma.checkIn.create({
      data: {
        habitId,
        userId,
        date: targetDate,
        status: input.status ?? 'completed',
        note: input.note?.trim() || null,
        mood: input.mood ?? null,
        createdAt: new Date().toISOString(),
      },
    });
    return mapCheckInRow(created);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppError(
        `${targetDate} sanasi uchun belgi allaqachon qo‘yilgan`,
        409,
        'CONFLICT'
      );
    }
    throw error;
  }
}

// CheckIn yangilashda ham yozuv egasi tekshiriladi.
export async function updateCheckIn(
  prisma: PrismaClient,
  userId: number,
  checkInId: number,
  input: {
    status?: 'completed' | 'skipped';
    note?: string | null;
    mood?: number | null;
  }
) {
  const existing = await prisma.checkIn.findFirst({
    where: { id: checkInId, userId },
  });

  if (!existing) {
    throw new AppError('Check-in belgisi topilmadi', 404, 'NOT_FOUND');
  }

  const result = await prisma.checkIn.updateMany({
    where: { id: checkInId, userId },
    data: {
      status: input.status ?? existing.status,
      note:
        input.note !== undefined
          ? input.note?.trim() || null
          : existing.note,
      mood: input.mood !== undefined ? input.mood : existing.mood,
    },
  });

  if (result.count === 0) {
    throw new AppError('Check-in belgisi topilmadi', 404, 'NOT_FOUND');
  }

  const updated = await prisma.checkIn.findFirst({
    where: { id: checkInId, userId },
  });
  if (!updated) {
    throw new AppError('Check-in belgisi topilmadi', 404, 'NOT_FOUND');
  }

  return mapCheckInRow(updated);
}

// Belgini faqat uning egasi o'chira oladi.
export async function deleteCheckIn(
  prisma: PrismaClient,
  userId: number,
  checkInId: number
) {
  const result = await prisma.checkIn.deleteMany({
    where: { id: checkInId, userId },
  });

  if (result.count === 0) {
    throw new AppError('Check-in belgisi topilmadi', 404, 'NOT_FOUND');
  }

  return { deleted: true, id: checkInId };
}
