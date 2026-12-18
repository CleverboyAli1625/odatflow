import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { mobileApi } from '../api/client';
import type { HabitCategory, HabitFrequency } from '../types/habit';
import type { RootStackParamList } from './TodayScreen';

const CATEGORIES: HabitCategory[] = [
  'Salomatlik',
  "Ta'lim",
  'Ish',
  'Sport',
  'Shaxsiy',
];

const FREQUENCIES: Array<{ value: HabitFrequency; label: string }> = [
  { value: 'daily', label: 'Har kuni' },
  { value: 'weekdays', label: 'Ish kunlari' },
  { value: 'weekly', label: 'Haftalik' },
];

const COLORS = [
  '#4CAF50',
  '#10B981',
  '#0284C7',
  '#3843FF',
  '#D97706',
  '#E11D48',
];

interface Props {
  navigation: NativeStackNavigationProp<RootStackParamList, 'HabitForm'>;
  route: RouteProp<RootStackParamList, 'HabitForm'>;
}

export function HabitFormScreen({ navigation, route }: Props) {
  const habitId = route.params?.habitId;
  const isEdit = Boolean(habitId);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Salomatlik');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [color, setColor] = useState('#3843FF');
  const [reminderTime, setReminderTime] = useState('08:00');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    navigation.setOptions({
      title: isEdit ? 'Odatni tahrirlash' : 'Yangi odat qo‘shish',
    });
  }, [isEdit, navigation]);

  useEffect(() => {
    if (!habitId) return;
    (async () => {
      try {
        const habit = await mobileApi.getHabit(habitId);
        setName(habit.name);
        setDescription(habit.description ?? '');
        setCategory(habit.category);
        setFrequency(habit.frequency);
        setColor(habit.color);
        setReminderTime(habit.reminderTime);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Odat ma’lumotini yuklab bo‘lmadi'
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [habitId]);

  const handleSave = async () => {
    setError(null);
    if (name.trim().length < 2) {
      setError('Odat nomi kamida 2 ta belgidan iborat bo‘lishi kerak');
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime.trim())) {
      setError('Eslatma vaqti HH:MM formatida bo‘lishi kerak (masalan: 08:30)');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        category,
        frequency,
        targetPerWeek: frequency === 'weekdays' ? 5 : 7,
        color,
        reminderTime: reminderTime.trim(),
      };
      if (isEdit && habitId) {
        await mobileApi.updateHabit(habitId, payload);
      } else {
        await mobileApi.createHabit(payload);
      }
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color="#3843FF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Text style={styles.label}>Odat nomi *</Text>
      <TextInput
        style={styles.input}
        placeholder="Masalan: Tonggi 20 daqiqa yugurish"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Tavsif</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Qisqacha izoh..."
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.label}>Kategoriya</Text>
      <View style={styles.chipRow}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, category === cat && styles.chipActive]}
            onPress={() => setCategory(cat)}
          >
            <Text
              style={[
                styles.chipText,
                category === cat && styles.chipTextActive,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Chastota</Text>
      <View style={styles.chipRow}>
        {FREQUENCIES.map((freq) => (
          <TouchableOpacity
            key={freq.value}
            style={[
              styles.chip,
              frequency === freq.value && styles.chipActive,
            ]}
            onPress={() => setFrequency(freq.value)}
          >
            <Text
              style={[
                styles.chipText,
                frequency === freq.value && styles.chipTextActive,
              ]}
            >
              {freq.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Eslatma vaqti (HH:MM)</Text>
      <TextInput
        style={styles.input}
        placeholder="08:00"
        value={reminderTime}
        onChangeText={setReminderTime}
      />

      <Text style={styles.label}>Rang</Text>
      <View style={styles.colorRow}>
        {COLORS.map((hex) => (
          <TouchableOpacity
            key={hex}
            style={[
              styles.colorDot,
              { backgroundColor: hex },
              color === hex && styles.colorDotSelected,
            ]}
            onPress={() => setColor(hex)}
          />
        ))}
      </View>

      <TouchableOpacity
        style={[styles.saveBtn, saving && styles.disabledBtn]}
        disabled={saving}
        onPress={() => void handleSave()}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.saveBtnText}>
            {isEdit ? 'O‘zgarishlarni saqlash' : 'Odat yaratish'}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  content: { padding: 16, paddingBottom: 32 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: '#B91C1C', fontSize: 13 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  chipActive: { backgroundColor: '#EEF0FF', borderColor: '#3843FF' },
  chipText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  chipTextActive: { color: '#3843FF' },
  colorRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  colorDot: { width: 34, height: 34, borderRadius: 17 },
  colorDotSelected: { borderWidth: 3, borderColor: '#0F172A' },
  saveBtn: {
    marginTop: 24,
    backgroundColor: '#3843FF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  disabledBtn: { opacity: 0.6 },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
