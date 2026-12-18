import { z } from 'zod';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email manzili kiritilishi shart')
    .email('Email formati noto‘g‘ri'),
  password: z
    .string()
    .min(1, 'Parol kiritilishi shart'),
});

export const registerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ism kamida 2 ta belgidan iborat bo‘lishi kerak')
    .max(80, 'Ism 80 ta belgidan oshmasligi kerak'),
  email: z
    .string()
    .trim()
    .min(1, 'Email manzili kiritilishi shart')
    .email('Email formati noto‘g‘ri'),
  password: z
    .string()
    .min(6, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak')
    .max(100, 'Parol 100 ta belgidan oshmasligi kerak'),
});

export const habitFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Odat nomi bo‘sh bo‘lmasligi kerak')
    .max(100, 'Odat nomi 100 ta belgidan oshmasligi kerak'),
  description: z
    .string()
    .trim()
    .max(300, 'Tavsif 300 ta belgidan oshmasligi kerak'),
  category: z.enum(['Salomatlik', "Ta'lim", 'Ish', 'Sport', 'Shaxsiy']),
  frequency: z.enum(['daily', 'weekdays', 'weekly']),
  targetPerWeek: z
    .number({ error: 'Haftalik maqsad raqam bo‘lishi kerak' })
    .int('Butun son kiriting')
    .min(1, 'Kamida 1 kun bo‘lishi kerak')
    .max(7, 'Ko‘pi bilan 7 kun bo‘lishi mumkin'),
  reminderTime: z
    .string()
    .regex(timeRegex, 'Eslatma vaqti HH:MM formatida bo‘lishi kerak'),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Rang #RRGGBB formatida bo‘lishi kerak'),
});

export const profileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ism kamida 2 ta belgidan iborat bo‘lishi kerak')
    .max(80, 'Ism 80 ta belgidan oshmasligi kerak'),
  dailyReminderTime: z
    .string()
    .regex(timeRegex, 'Vaqt HH:MM formatida bo‘lishi kerak'),
  remindersEnabled: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type HabitFormValues = z.infer<typeof habitFormSchema>;
export type ProfileFormValues = z.infer<typeof profileFormSchema>;
