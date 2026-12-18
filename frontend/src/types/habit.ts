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
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface ReminderPreference {
  id: number;
  dailyReminderTime: string;
  remindersEnabled: boolean;
}

export interface Habit {
  id: number;
  name: string;
  description: string | null;
  category: HabitCategory;
  frequency: HabitFrequency;
  targetPerWeek: number;
  reminderTime: string;
  color: string;
  archived: boolean;
  createdAt: string;
  currentStreak?: number;
  longestStreak?: number;
  doneToday?: boolean;
  todayStatus?: CheckInStatus | null;
  todayCheckInId?: number | null;
  todayMood?: number | null;
  todayNote?: string | null;
}

export interface HabitWithCheckIns extends Habit {
  checkIns: CheckIn[];
}

export interface HabitStatsResponse {
  habitId: number;
  name: string;
  currentStreak: number;
  longestStreak: number;
  totalCheckIns: number;
  completionRate30d?: number;
  last7Days: Array<{ date: string; done: boolean }>;
}

export interface StatsSummaryResponse {
  date: string;
  totalHabits: number;
  doneTodayCount: number;
  completionRateToday: number;
}

export interface CalendarDayCell {
  date: string;
  dayNumber: number;
  weekdayLabel: string;
  done: boolean;
  skipped?: boolean;
  isToday: boolean;
}

export interface CheckIn {
  id: number;
  habitId: number;
  date: string; // YYYY-MM-DD
  status: CheckInStatus;
  note: string | null;
  mood: number | null; // 1..5
  createdAt: string;
}

export interface Reminder {
  id: number;
  habitId: number | null;
  habitName?: string | null;
  title: string;
  message: string;
  scheduledTime: string; // HH:mm
  date: string; // YYYY-MM-DD
  isRead: boolean;
  channel: 'in_app' | 'browser_push';
  createdAt: string;
}

export interface HabitStreakSummary {
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  completionRate30d: number;
}

export interface DailyBarPoint {
  date: string;
  label: string;
  completed: number;
  target: number;
  rate: number;
}
