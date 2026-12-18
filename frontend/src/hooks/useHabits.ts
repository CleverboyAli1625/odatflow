import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type {
  CheckInStatus,
  Habit,
  HabitCategory,
  HabitFrequency,
  HabitStatsResponse,
  HabitWithCheckIns,
} from '../types/habit';

export const HABITS_QUERY_KEY = (includeArchived = false) =>
  ['habits', { includeArchived }] as const;
export const HABIT_DETAIL_QUERY_KEY = (id: number) =>
  ['habit', id] as const;
export const HABIT_STATS_QUERY_KEY = (id: number) =>
  ['habit-stats', id] as const;

export function useHabitsQuery(includeArchived = false) {
  return useQuery({
    queryKey: HABITS_QUERY_KEY(includeArchived),
    queryFn: async () => {
      const res = await api.getHabits(includeArchived);
      return res.habits;
    },
  });
}

export function useHabitDetailQuery(habitId: number, enabled = true) {
  return useQuery<{ habit: HabitWithCheckIns; stats: HabitStatsResponse }>({
    queryKey: HABIT_DETAIL_QUERY_KEY(habitId),
    enabled: enabled && Number.isInteger(habitId) && habitId > 0,
    queryFn: async () => {
      const [detailRes, statsRes] = await Promise.all([
        api.getHabit(habitId),
        api.getHabitStats(habitId),
      ]);
      return {
        habit: detailRes.habit,
        stats: statsRes,
      };
    },
  });
}

export function useCreateHabitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      name: string;
      description?: string | null;
      color?: string;
      category?: HabitCategory;
      frequency?: HabitFrequency;
      targetPerWeek?: number;
      reminderTime?: string;
    }) => api.createHabit(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}

export function useUpdateHabitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: Partial<{
        name: string;
        description: string | null;
        color: string;
        category: HabitCategory;
        frequency: HabitFrequency;
        targetPerWeek: number;
        reminderTime: string;
        archived: boolean;
      }>;
    }) => api.updateHabit(id, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
      queryClient.invalidateQueries({
        queryKey: HABIT_DETAIL_QUERY_KEY(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}

export function useDeleteHabitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteHabit(id),
    onSuccess: async (_data, id) => {
      await queryClient.cancelQueries({ queryKey: HABIT_DETAIL_QUERY_KEY(id) });
      queryClient.invalidateQueries({ queryKey: ['habits'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['checkins'] });
    },
  });
}

export interface TodayCheckInVariables {
  habit: Habit;
  action: 'complete' | 'skip' | 'undo' | 'updateMeta';
  mood?: number | null;
  note?: string | null;
}

// Bugungi odatlar ro'yxati uchun optimistik yangilanishli check-in mutatsiyasi
export function useTodayCheckInMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ habit, action, mood, note }: TodayCheckInVariables) => {
      const nextMood = mood !== undefined ? mood : habit.todayMood ?? null;
      const nextNote = note !== undefined ? note : habit.todayNote ?? null;

      if (action === 'undo') {
        if (!habit.todayCheckInId) return null;
        await api.deleteCheckIn(habit.todayCheckInId);
        return null;
      }

      if (action === 'updateMeta') {
        if (habit.todayCheckInId) {
          const { checkIn } = await api.updateCheckIn(habit.todayCheckInId, {
            mood: nextMood,
            note: nextNote,
          });
          return checkIn;
        }
        const { checkIn } = await api.createCheckIn(habit.id, {
          status: 'completed',
          mood: nextMood,
          note: nextNote,
        });
        return checkIn;
      }

      const targetStatus: CheckInStatus =
        action === 'complete' ? 'completed' : 'skipped';

      if (habit.todayCheckInId) {
        if (habit.todayStatus === targetStatus && mood === undefined && note === undefined) {
          await api.deleteCheckIn(habit.todayCheckInId);
          return null;
        }
        const { checkIn } = await api.updateCheckIn(habit.todayCheckInId, {
          status: targetStatus,
          mood: nextMood,
          note: nextNote,
        });
        return checkIn;
      }

      const { checkIn } = await api.createCheckIn(habit.id, {
        status: targetStatus,
        mood: nextMood,
        note: nextNote,
      });
      return checkIn;
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ['habits'] });

      const prevActive = queryClient.getQueryData<Habit[]>(
        HABITS_QUERY_KEY(false)
      );
      const prevAll = queryClient.getQueryData<Habit[]>(
        HABITS_QUERY_KEY(true)
      );

      const applyOptimistic = (list: Habit[] | undefined): Habit[] | undefined => {
        if (!list) return list;
        return list.map((h) => {
          if (h.id !== variables.habit.id) return h;

          const { action, mood, note } = variables;
          const nextMood = mood !== undefined ? mood : h.todayMood ?? null;
          const nextNote = note !== undefined ? note : h.todayNote ?? null;

          if (action === 'undo') {
            return {
              ...h,
              doneToday: false,
              todayStatus: null,
              todayCheckInId: null,
              todayMood: null,
              todayNote: null,
              currentStreak: h.doneToday
                ? Math.max(0, (h.currentStreak ?? 0) - 1)
                : h.currentStreak ?? 0,
            };
          }

          if (action === 'updateMeta') {
            return {
              ...h,
              doneToday: h.todayCheckInId ? h.doneToday : true,
              todayStatus: h.todayStatus ?? 'completed',
              todayMood: nextMood,
              todayNote: nextNote,
            };
          }

          const targetStatus: CheckInStatus =
            action === 'complete' ? 'completed' : 'skipped';

          // Qayta bosilsa bekor qilish (toggle)
          if (
            h.todayCheckInId &&
            h.todayStatus === targetStatus &&
            mood === undefined &&
            note === undefined
          ) {
            return {
              ...h,
              doneToday: false,
              todayStatus: null,
              todayCheckInId: null,
              todayMood: null,
              todayNote: null,
              currentStreak:
                targetStatus === 'completed'
                  ? Math.max(0, (h.currentStreak ?? 0) - 1)
                  : h.currentStreak ?? 0,
            };
          }

          const wasCompleted = h.todayStatus === 'completed';
          const willBeCompleted = targetStatus === 'completed';
          let nextStreak = h.currentStreak ?? 0;
          if (targetStatus === 'skipped') {
            nextStreak = 0;
          } else if (!wasCompleted && willBeCompleted) {
            nextStreak += 1;
          }

          return {
            ...h,
            doneToday: willBeCompleted,
            todayStatus: targetStatus,
            todayMood: nextMood,
            todayNote: nextNote,
            currentStreak: nextStreak,
          };
        });
      };

      if (prevActive) {
        queryClient.setQueryData(HABITS_QUERY_KEY(false), applyOptimistic(prevActive));
      }
      if (prevAll) {
        queryClient.setQueryData(HABITS_QUERY_KEY(true), applyOptimistic(prevAll));
      }

      return { prevActive, prevAll };
    },
    onSuccess: (checkIn, variables) => {
      const patchCheckInId = (list: Habit[] | undefined): Habit[] | undefined => {
        if (!list) return list;
        return list.map((h) => {
          if (h.id !== variables.habit.id) return h;
          if (!checkIn) {
            return {
              ...h,
              doneToday: false,
              todayStatus: null,
              todayCheckInId: null,
              todayMood: null,
              todayNote: null,
            };
          }
          return {
            ...h,
            doneToday: checkIn.status === 'completed',
            todayStatus: checkIn.status,
            todayCheckInId: checkIn.id,
            todayMood: checkIn.mood,
            todayNote: checkIn.note,
          };
        });
      };

      queryClient.setQueryData(HABITS_QUERY_KEY(false), patchCheckInId);
      queryClient.setQueryData(HABITS_QUERY_KEY(true), patchCheckInId);
    },
    onError: (_err, _variables, context) => {
      if (context?.prevActive) {
        queryClient.setQueryData(HABITS_QUERY_KEY(false), context.prevActive);
      }
      if (context?.prevAll) {
        queryClient.setQueryData(HABITS_QUERY_KEY(true), context.prevAll);
      }
    },
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
      queryClient.invalidateQueries({
        queryKey: HABIT_DETAIL_QUERY_KEY(variables.habit.id),
      });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['checkins'] });
    },
  });
}
