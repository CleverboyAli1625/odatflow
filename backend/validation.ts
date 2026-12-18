import { z } from 'zod';
import { isValidISODate } from './utils/habitStats.ts';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const habitCategories = [
  'Salomatlik',
  "Ta'lim",
  'Ish',
  'Sport',
  'Shaxsiy',
] as const;

export const habitFrequencies = ['daily', 'weekdays', 'weekly'] as const;

// Ro'yxatdan o'tish va kirish sxemalari
export const registerSchema = z
  .object({
    name: z
      .string({ error: 'Ism kiritilishi shart' })
      .trim()
      .min(2, 'Ism kamida 2 ta belgidan iborat bo‘lishi kerak')
      .max(80, 'Ism 80 ta belgidan oshmasligi kerak'),
    email: z
      .string({ error: 'Email kiritilishi shart' })
      .trim()
      .email('Email formati noto‘g‘ri')
      .toLowerCase(),
    password: z
      .string({ error: 'Parol kiritilishi shart' })
      .min(6, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak')
      .max(100, 'Parol juda uzun'),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z
      .string({ error: 'Email kiritilishi shart' })
      .trim()
      .email('Email formati noto‘g‘ri')
      .toLowerCase(),
    password: z
      .string({ error: 'Parol kiritilishi shart' })
      .min(1, 'Parol bo‘sh bo‘lmasligi kerak'),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: z
      .string({ error: 'Ism kiritilishi shart' })
      .trim()
      .min(2, 'Ism kamida 2 ta belgidan iborat bo‘lishi kerak')
      .max(80, 'Ism 80 ta belgidan oshmasligi kerak')
      .optional(),
    dailyReminderTime: z
      .string()
      .regex(timeRegex, 'Vaqt HH:MM formatida bo‘lishi kerak')
      .optional(),
    remindersEnabled: z.boolean().optional(),
  })
  .strict();

// Odat yaratish uchun validatsiya sxemasi
export const createHabitSchema = z
  .object({
    name: z
      .string({ error: 'Odat nomi (name) kiritilishi shart' })
      .trim()
      .min(1, 'Odat nomi bo‘sh bo‘lmasligi kerak')
      .max(100, 'Odat nomi 100 ta belgidan oshmasligi kerak'),
    description: z.string().trim().max(300).nullable().optional(),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Rang #RRGGBB formatida bo‘lishi kerak')
      .optional()
      .default('#4CAF50'),
    category: z.enum(habitCategories).optional().default('Salomatlik'),
    frequency: z.enum(habitFrequencies).optional().default('daily'),
    targetPerWeek: z.number().int().min(1).max(7).optional().default(7),
    reminderTime: z
      .string()
      .regex(timeRegex, 'Eslatma vaqti HH:MM formatida bo‘lishi kerak')
      .optional()
      .default('08:00'),
  })
  .strict();

// Odatni tahrirlash uchun validatsiya sxemasi
export const updateHabitSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Odat nomi bo‘sh bo‘lmasligi kerak')
      .max(100)
      .optional(),
    description: z.string().trim().max(300).nullable().optional(),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Rang #RRGGBB formatida bo‘lishi kerak')
      .optional(),
    category: z.enum(habitCategories).optional(),
    frequency: z.enum(habitFrequencies).optional(),
    targetPerWeek: z.number().int().min(1).max(7).optional(),
    reminderTime: z
      .string()
      .regex(timeRegex, 'Eslatma vaqti HH:MM formatida bo‘lishi kerak')
      .optional(),
    archived: z.boolean().optional(),
  })
  .strict();

// Check-in yaratish uchun validatsiya sxemasi (YYYY-MM-DD va haqiqiy kalendar sanasi)
export const createCheckInSchema = z
  .object({
    date: z
      .string()
      .refine((v) => isValidISODate(v), {
        message: 'Sana YYYY-MM-DD formatida va haqiqiy kalendar sanasi bo‘lishi kerak',
      })
      .optional(),
    status: z.enum(['completed', 'skipped']).optional().default('completed'),
    note: z.string().trim().max(300).nullable().optional(),
    mood: z.number().int().min(1).max(5).nullable().optional(),
  })
  .strict();

export const updateCheckInSchema = z
  .object({
    status: z.enum(['completed', 'skipped']).optional(),
    note: z.string().trim().max(300).nullable().optional(),
    mood: z.number().int().min(1).max(5).nullable().optional(),
  })
  .strict();

export const preferencesSchema = z
  .object({
    dailyReminderTime: z
      .string()
      .regex(timeRegex, 'Vaqt HH:MM formatida bo‘lishi kerak'),
    remindersEnabled: z.boolean(),
  })
  .strict();

export const testReminderSchema = z
  .object({
    habitId: z.number().int().positive().nullable().optional().default(null),
    title: z.string().trim().min(2).max(120).optional(),
    message: z.string().trim().min(2).max(300).optional(),
  })
  .strict();
