export type HabitCategory =
  | 'Salomatlik'
  | "Ta'lim"
  | 'Ish'
  | 'Sport'
  | 'Shaxsiy';

export type HabitFrequency = 'daily' | 'weekdays' | 'weekly';
export type CheckInStatus = 'completed' | 'skipped';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'student' | 'admin';
  dailyReminderTime: string;
  remindersEnabled: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface CheckIn {
  id: number;
  habitId: number;
  date: string;
  status: CheckInStatus;
  note: string | null;
  mood: number | null;
  createdAt: string;
}

export interface Habit {
  id: number;
  name: string;
  description: string | null;
  color: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  targetPerWeek: number;
  reminderTime: string;
  archived: boolean;
  createdAt: string;
  currentStreak: number;
  longestStreak: number;
  doneToday: boolean;
  todayCheckInId: number | null;
  todayStatus: CheckInStatus | null;
  todayMood: number | null;
  todayNote: string | null;
}

export interface HabitWithCheckIns extends Habit {
  checkIns: CheckIn[];
}

export interface HabitStatsResponse {
  currentStreak: number;
  longestStreak: number;
  totalCheckIns: number;
  completionRate30d: number;
  last7Days: Array<{
    date: string;
    done: boolean;
    status: CheckInStatus | null;
  }>;
}

export interface StatsSummaryResponse {
  date: string;
  totalHabits: number;
  doneTodayCount: number;
  completionRateToday: number;
  averageMood: number | null;
  activeStreaks: number;
  last7Days: Array<{
    date: string;
    label: string;
    completed: number;
    total: number;
  }>;
  habitBreakdown: Array<{
    id: number;
    name: string;
    color: string;
    category: string;
    currentStreak: number;
    longestStreak: number;
    doneLast7Days: number;
    doneToday: boolean;
  }>;
}

export interface Reminder {
  id: number;
  habitId: number | null;
  habitName: string | null;
  title: string;
  message: string;
  scheduledTime: string;
  date: string;
  isRead: boolean;
  channel: 'in_app' | 'browser_push';
  createdAt: string;
}

export interface ReminderPreference {
  id: number;
  dailyReminderTime: string;
  remindersEnabled: boolean;
}
