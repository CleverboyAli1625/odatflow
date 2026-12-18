import { apiClient, ApiError } from './axios';
import type {
  AuthResponse,
  CheckIn,
  CheckInStatus,
  Habit,
  HabitCategory,
  HabitFrequency,
  HabitStatsResponse,
  HabitWithCheckIns,
  Reminder,
  ReminderPreference,
  StatsSummaryResponse,
  User,
} from '../types/habit';

export { ApiError };

export const api = {
  // Auth
  login: async (body: { email: string; password: string }) => {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/login', body);
    return data;
  },
  register: async (body: { name: string; email: string; password: string }) => {
    const { data } = await apiClient.post<AuthResponse>(
      '/api/auth/register',
      body
    );
    return data;
  },
  demoLogin: async () => {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/demo');
    return data;
  },
  logout: async () => {
    const { data } = await apiClient.post<{ ok: boolean }>('/api/auth/logout');
    return data;
  },
  getMe: async () => {
    const { data } = await apiClient.get<{ user: User }>('/api/auth/me');
    return data.user;
  },
  updateMe: async (body: {
    name?: string;
    dailyReminderTime?: string;
    remindersEnabled?: boolean;
  }) => {
    const { data } = await apiClient.put<{ user: User }>('/api/auth/me', body);
    return data.user;
  },

  // Habit CRUD
  getHabits: async (includeArchived = false) => {
    const { data } = await apiClient.get<{ habits: Habit[] }>('/api/habits', {
      params: { includeArchived: includeArchived ? 'true' : 'false' },
    });
    return data;
  },
  getHabit: async (id: number) => {
    const { data } = await apiClient.get<{ habit: HabitWithCheckIns }>(
      `/api/habits/${id}`
    );
    return data;
  },
  createHabit: async (body: {
    name: string;
    description?: string | null;
    color?: string;
    category?: HabitCategory;
    frequency?: HabitFrequency;
    targetPerWeek?: number;
    reminderTime?: string;
  }) => {
    const { data } = await apiClient.post<{ habit: Habit }>(
      '/api/habits',
      body
    );
    return data;
  },
  updateHabit: async (
    id: number,
    body: Partial<{
      name: string;
      description: string | null;
      color: string;
      category: HabitCategory;
      frequency: HabitFrequency;
      targetPerWeek: number;
      reminderTime: string;
      archived: boolean;
    }>
  ) => {
    const { data } = await apiClient.put<{ habit: Habit }>(
      `/api/habits/${id}`,
      body
    );
    return data;
  },
  deleteHabit: async (id: number) => {
    const { data } = await apiClient.delete<{ deleted: boolean; id: number }>(
      `/api/habits/${id}`
    );
    return data;
  },

  // CheckIn CRUD
  getCheckIns: async () => {
    const { data } = await apiClient.get<{ checkIns: CheckIn[] }>(
      '/api/checkins'
    );
    return data;
  },
  createCheckIn: async (
    habitId: number,
    body: {
      date?: string;
      status?: CheckInStatus;
      note?: string | null;
      mood?: number | null;
    } = {}
  ) => {
    const { data } = await apiClient.post<{ checkIn: CheckIn }>(
      `/api/habits/${habitId}/checkins`,
      body
    );
    return data;
  },
  updateCheckIn: async (
    checkInId: number,
    body: {
      status?: CheckInStatus;
      note?: string | null;
      mood?: number | null;
    }
  ) => {
    const { data } = await apiClient.put<{ checkIn: CheckIn }>(
      `/api/checkins/${checkInId}`,
      body
    );
    return data;
  },
  deleteCheckIn: async (checkInId: number) => {
    const { data } = await apiClient.delete<{ deleted: boolean; id: number }>(
      `/api/checkins/${checkInId}`
    );
    return data;
  },

  // Statistika
  getHabitStats: async (habitId: number) => {
    const { data } = await apiClient.get<HabitStatsResponse>(
      `/api/habits/${habitId}/stats`
    );
    return data;
  },
  getSummaryStats: async () => {
    const { data } = await apiClient.get<StatsSummaryResponse>(
      '/api/stats/summary'
    );
    return data;
  },

  // Kunlik eslatmalar
  getReminders: async () => {
    const { data } = await apiClient.get<{
      reminders: Reminder[];
      preferences: ReminderPreference;
    }>('/api/reminders');
    return data;
  },
  updatePreferences: async (body: {
    dailyReminderTime: string;
    remindersEnabled: boolean;
  }) => {
    const { data } = await apiClient.put<{ preferences: ReminderPreference }>(
      '/api/reminders/preferences',
      body
    );
    return data;
  },
  checkDueReminders: async () => {
    const { data } = await apiClient.post<{
      createdCount: number;
      reminders: Reminder[];
    }>('/api/reminders/check-due');
    return data;
  },
  sendTestReminder: async (body?: {
    habitId?: number | null;
    title?: string;
    message?: string;
  }) => {
    const { data } = await apiClient.post<{ reminder: Reminder }>(
      '/api/reminders/test',
      body ?? {}
    );
    return data;
  },
  markReminderRead: async (id: number) => {
    const { data } = await apiClient.patch<{ ok: boolean; id: number }>(
      `/api/reminders/${id}/read`
    );
    return data;
  },
  markAllRemindersRead: async () => {
    const { data } = await apiClient.post<{ ok: boolean }>(
      '/api/reminders/read-all'
    );
    return data;
  },
};
