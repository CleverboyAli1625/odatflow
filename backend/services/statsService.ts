import type { CheckIn, Habit, PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError.ts';
import {
  computeHabitStreak,
  getShortWeekdayUz,
  getTashkentDateISO,
  shiftDaysISO,
} from '../utils/habitStats.ts';
import type { HabitFrequency } from '../types/habit.ts';

function toStreakEntries(checkIns: CheckIn[]) {
  return checkIns.map((checkIn) => ({
    date: checkIn.date,
    status: checkIn.status as 'completed' | 'skipped',
  }));
}

// Odat statistikasi shu foydalanuvchining Prisma CheckIn yozuvlaridan hisoblanadi.
export async function getHabitStats(
  prisma: PrismaClient,
  userId: number,
  habitId: number,
  now: Date = new Date()
) {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    include: {
      checkIns: {
        where: { userId },
        orderBy: { date: 'desc' },
      },
    },
  });

  if (!habit) {
    throw new AppError('Odat topilmadi', 404, 'NOT_FOUND');
  }

  const todayISO = getTashkentDateISO(now);
  const streak = computeHabitStreak(
    toStreakEntries(habit.checkIns),
    todayISO,
    habit.frequency as HabitFrequency
  );
  const completedDates = new Set(
    habit.checkIns
      .filter((checkIn) => checkIn.status === 'completed')
      .map((checkIn) => checkIn.date)
  );

  const last7Days: Array<{ date: string; done: boolean }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = shiftDaysISO(todayISO, -offset);
    last7Days.push({ date, done: completedDates.has(date) });
  }

  return {
    habitId: habit.id,
    name: habit.name,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    totalCheckIns: streak.totalCompleted,
    completionRate30d: streak.completionRate30d,
    last7Days,
  };
}

// Umumiy statistika ham Habit va CheckIn modellaridan Prisma orqali olinadi.
export async function getSummaryStats(
  prisma: PrismaClient,
  userId: number,
  now: Date = new Date()
) {
  const todayISO = getTashkentDateISO(now);
  const activeHabits = await prisma.habit.findMany({
    where: { userId, archived: 0 },
    include: {
      checkIns: {
        where: { userId },
      },
    },
    orderBy: { id: 'desc' },
  });

  const activeIds = new Set(activeHabits.map((habit) => habit.id));
  const allCheckIns = activeHabits.flatMap((habit) => habit.checkIns);
  const checkInsByHabit = new Map<number, CheckIn[]>(
    activeHabits.map((habit) => [habit.id, habit.checkIns])
  );
  const moodValues = allCheckIns
    .map((checkIn) => checkIn.mood)
    .filter((mood): mood is number => typeof mood === 'number' && mood >= 1 && mood <= 5);

  const last7Dates: string[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    last7Dates.push(shiftDaysISO(todayISO, -offset));
  }
  const last7Set = new Set(last7Dates);

  let doneTodayCount = 0;
  let activeStreaks = 0;

  const habitBreakdown = activeHabits.map((habit: Habit) => {
    const habitCheckIns = checkInsByHabit.get(habit.id) ?? [];
    const streak = computeHabitStreak(
      toStreakEntries(habitCheckIns),
      todayISO,
      habit.frequency as HabitFrequency
    );
    const doneToday = habitCheckIns.some(
      (checkIn) =>
        checkIn.date === todayISO && checkIn.status === 'completed'
    );
    const doneLast7Days = habitCheckIns.filter(
      (checkIn) =>
        checkIn.status === 'completed' && last7Set.has(checkIn.date)
    ).length;

    if (doneToday) doneTodayCount += 1;
    if (streak.currentStreak > 0) activeStreaks += 1;

    return {
      id: habit.id,
      name: habit.name,
      color: habit.color,
      category: habit.category,
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      doneLast7Days,
      doneToday,
    };
  });

  const totalHabits = activeHabits.length;
  const completionRateToday =
    totalHabits > 0 ? Math.round((doneTodayCount / totalHabits) * 100) : 0;
  const averageMood =
    moodValues.length > 0
      ? Math.round(
          (moodValues.reduce((sum, value) => sum + value, 0) /
            moodValues.length) *
            10
        ) / 10
      : null;

  const completedByDate = new Map<string, number>();
  for (const checkIn of allCheckIns) {
    if (
      activeIds.has(checkIn.habitId) &&
      checkIn.status === 'completed' &&
      last7Set.has(checkIn.date)
    ) {
      completedByDate.set(
        checkIn.date,
        (completedByDate.get(checkIn.date) ?? 0) + 1
      );
    }
  }

  const last7Days = last7Dates.map((date) => ({
    date,
    label: getShortWeekdayUz(date),
    completed: completedByDate.get(date) ?? 0,
    total: totalHabits,
  }));

  return {
    date: todayISO,
    totalHabits,
    doneTodayCount,
    completionRateToday,
    averageMood,
    activeStreaks,
    last7Days,
    habitBreakdown,
  };
}
