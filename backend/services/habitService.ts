import type { CheckIn, Habit, PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError.ts';
import {
  computeHabitStreak,
  getTashkentDateISO,
} from '../utils/habitStats.ts';
import type { HabitCategory, HabitFrequency } from '../types/habit.ts';

export interface CreateHabitInput {
  name: string;
  description?: string | null;
  color?: string;
  category?: HabitCategory;
  frequency?: HabitFrequency;
  targetPerWeek?: number;
  reminderTime?: string;
}

export interface UpdateHabitInput {
  name?: string;
  description?: string | null;
  color?: string;
  category?: HabitCategory;
  frequency?: HabitFrequency;
  targetPerWeek?: number;
  reminderTime?: string;
  archived?: boolean;
}

function mapHabitRow(row: Habit) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    category: row.category as HabitCategory,
    frequency: row.frequency as HabitFrequency,
    targetPerWeek: row.targetPerWeek,
    reminderTime: row.reminderTime,
    archived: row.archived === 1,
    createdAt: row.createdAt,
  };
}

function mapCheckInStatus(status: string): 'completed' | 'skipped' {
  if (status === 'completed' || status === 'skipped') return status;
  throw new AppError('Check-in holati bazada noto‘g‘ri', 500, 'INTERNAL_ERROR');
}

function mapCheckInRow(row: CheckIn) {
  return {
    id: row.id,
    habitId: row.habitId,
    date: row.date,
    status: mapCheckInStatus(row.status),
    note: row.note,
    mood: row.mood,
    createdAt: row.createdAt,
  };
}

function mapHabitWithProgress(row: Habit, checkIns: CheckIn[], todayISO: string) {
  const streak = computeHabitStreak(
    checkIns.map(mapCheckInRow),
    todayISO,
    row.frequency as HabitFrequency
  );
  const todayCheckIn = checkIns.find((checkIn) => checkIn.date === todayISO);

  return {
    ...mapHabitRow(row),
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    doneToday: todayCheckIn?.status === 'completed',
    todayStatus: todayCheckIn
      ? mapCheckInStatus(todayCheckIn.status)
      : null,
    todayCheckInId: todayCheckIn?.id ?? null,
    todayMood: todayCheckIn?.mood ?? null,
    todayNote: todayCheckIn?.note ?? null,
  };
}

// Prisma orqali Habit va unga tegishli CheckInlarni olib, joriy streakni hisoblaydi.
export async function getAllHabits(
  prisma: PrismaClient,
  userId: number,
  includeArchived = false,
  now: Date = new Date()
) {
  const todayISO = getTashkentDateISO(now);
  const habits = await prisma.habit.findMany({
    where: { userId, ...(includeArchived ? {} : { archived: 0 }) },
    include: {
      checkIns: {
        where: { userId },
        orderBy: { date: 'desc' },
      },
    },
    orderBy: [{ archived: 'asc' }, { id: 'desc' }],
  });

  return habits.map((habit) =>
    mapHabitWithProgress(habit, habit.checkIns, todayISO)
  );
}

// Faqat egasiga tegishli odatni qaytaradi; begona ID foydalanuvchiga oshkor qilinmaydi.
export async function getHabitById(
  prisma: PrismaClient,
  userId: number,
  habitId: number,
  now: Date = new Date()
) {
  const todayISO = getTashkentDateISO(now);
  const row = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    include: {
      checkIns: {
        where: { userId },
        orderBy: { date: 'desc' },
      },
    },
  });

  if (!row) {
    throw new AppError('Odat topilmadi', 404, 'NOT_FOUND');
  }

  return {
    ...mapHabitWithProgress(row, row.checkIns, todayISO),
    checkIns: row.checkIns.map(mapCheckInRow),
  };
}

// Yangi Habit yozuvi Prisma Client orqali bazaga saqlanadi.
export async function createHabit(
  prisma: PrismaClient,
  userId: number,
  input: CreateHabitInput
) {
  const name = input.name.trim();
  if (!name) {
    throw new AppError('Odat nomi bo‘sh bo‘lmasligi kerak', 400, 'VALIDATION_ERROR');
  }

  const created = await prisma.habit.create({
    data: {
      userId,
      name,
      description: input.description?.trim() || null,
      color: input.color ?? '#4CAF50',
      category: input.category ?? 'Salomatlik',
      frequency: input.frequency ?? 'daily',
      targetPerWeek: input.targetPerWeek ?? 7,
      reminderTime: input.reminderTime ?? '08:00',
      archived: 0,
      createdAt: new Date().toISOString(),
    },
  });
  return getHabitById(prisma, userId, created.id);
}

// Odatni yangilashdan oldin egasini tekshiradi va keyin Prisma updateMany ishlatadi.
export async function updateHabit(
  prisma: PrismaClient,
  userId: number,
  habitId: number,
  input: UpdateHabitInput
) {
  const existing = await prisma.habit.findFirst({
    where: { id: habitId, userId },
  });

  if (!existing) {
    throw new AppError('Odat topilmadi', 404, 'NOT_FOUND');
  }

  const nextName =
    input.name !== undefined ? input.name.trim() : existing.name;
  if (!nextName) {
    throw new AppError('Odat nomi bo‘sh bo‘lmasligi kerak', 400, 'VALIDATION_ERROR');
  }

  const data: {
    name: string;
    description?: string | null;
    color?: string;
    category?: string;
    frequency?: string;
    targetPerWeek?: number;
    reminderTime?: string;
    archived?: number;
  } = { name: nextName };
  if (input.description !== undefined) {
    data.description = input.description?.trim() || null;
  }
  if (input.color !== undefined) data.color = input.color;
  if (input.category !== undefined) data.category = input.category;
  if (input.frequency !== undefined) data.frequency = input.frequency;
  if (input.targetPerWeek !== undefined) data.targetPerWeek = input.targetPerWeek;
  if (input.reminderTime !== undefined) data.reminderTime = input.reminderTime;
  if (input.archived !== undefined) data.archived = input.archived ? 1 : 0;

  const result = await prisma.habit.updateMany({
    where: { id: habitId, userId },
    data,
  });
  if (result.count === 0) {
    throw new AppError('Odat topilmadi', 404, 'NOT_FOUND');
  }

  return getHabitById(prisma, userId, habitId);
}

// Habit o'chirilganda SQLite foreign key kaskadi uning CheckInlarini ham o'chiradi.
export async function deleteHabit(
  prisma: PrismaClient,
  userId: number,
  habitId: number
) {
  const result = await prisma.habit.deleteMany({ where: { id: habitId, userId } });

  if (result.count === 0) {
    throw new AppError('Odat topilmadi', 404, 'NOT_FOUND');
  }

  return { deleted: true, id: habitId };
}
