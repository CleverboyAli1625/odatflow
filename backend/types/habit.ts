export type HabitCategory =
  | 'Salomatlik'
  | "Ta'lim"
  | 'Ish'
  | 'Sport'
  | 'Shaxsiy';

export type HabitFrequency = 'daily' | 'weekdays' | 'weekly';

export type CheckInStatus = 'completed' | 'skipped';

export interface CheckIn {
  id: number;
  habitId: number;
  date: string; // YYYY-MM-DD
  status: CheckInStatus;
  note: string | null;
  mood: number | null; // 1..5
  createdAt: string;
}

export interface HabitStreakSummary {
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  completionRate30d: number;
}
