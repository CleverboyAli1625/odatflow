import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { mobileApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Habit } from '../types/habit';
import { addDaysISO, getTashkentDateISO } from '../utils/tashkentDate';

export type RootStackParamList = {
  MainTabs: undefined;
  HabitDetail: { habitId: number };
  HabitForm: { habitId?: number };
  Reminders: undefined;
};

interface Props {
  navigation: NativeStackNavigationProp<RootStackParamList>;
}

export function TodayScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyHabitId, setBusyHabitId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHabits = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await mobileApi.getHabits(false);
      setHabits(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Odatlarni yuklab bo‘lmadi'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadHabits(false);
    }, [loadHabits])
  );

  const doneCount = useMemo(
    () => habits.filter((h) => h.doneToday).length,
    [habits]
  );
  const progressPercent =
    habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;
  const todayISO = getTashkentDateISO();
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = addDaysISO(todayISO, index - 3);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    return {
      date,
      dayNumber: date.slice(-2),
      label: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'][weekday],
      isToday: date === todayISO,
    };
  });

  const handleToggleToday = async (habit: Habit) => {
    setBusyHabitId(habit.id);
    setError(null);
    try {
      if (habit.todayCheckInId) {
        await mobileApi.deleteCheckIn(habit.todayCheckInId);
      } else {
        await mobileApi.createCheckIn(habit.id, {
          date: getTashkentDateISO(new Date()),
          status: 'completed',
          mood: 5,
        });
      }
      await loadHabits(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Amalni bajarib bo‘lmadi');
    } finally {
      setBusyHabitId(null);
    }
  };

  const handleSkipToday = async (habit: Habit) => {
    setBusyHabitId(habit.id);
    setError(null);
    try {
      if (habit.todayCheckInId) {
        await mobileApi.deleteCheckIn(habit.todayCheckInId);
      }
      await mobileApi.createCheckIn(habit.id, {
        date: getTashkentDateISO(new Date()),
        status: 'skipped',
      });
      await loadHabits(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Amalni bajarib bo‘lmadi');
    } finally {
      setBusyHabitId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.greetingBlock}>
        <Text style={styles.greeting}>
          Salom, {user?.name?.trim().split(/\s+/)[0] ?? 'Do‘st'} 👋
        </Text>
        <Text style={styles.dateText}>
          Keling, bugungi odatlarni birga mustahkamlaymiz!
        </Text>
      </View>
      <View style={styles.weekStrip}>
        {weekDays.map((day) => (
          <View
            key={day.date}
            style={[styles.weekDay, day.isToday && styles.weekDayToday]}
          >
            <Text
              style={[
                styles.weekDayNumber,
                day.isToday && styles.weekDayTextToday,
              ]}
            >
              {day.dayNumber}
            </Text>
            <Text
              style={[
                styles.weekDayLabel,
                day.isToday && styles.weekDayTextToday,
              ]}
            >
              {day.label}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.headerCard}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.progressHeading}>
              {habits.length === 0
                ? 'Bugungi maqsadlarni boshlang!'
                : progressPercent === 100
                  ? 'Barcha odatlar bajarildi! 🎉'
                  : 'Bugungi odatlarni davom ettiramiz!'}
            </Text>
            <Text style={styles.progressLabel}>
              {doneCount} / {habits.length} bajarildi
            </Text>
          </View>
          <View style={styles.progressBadge}>
            <Text style={styles.progressValue}>{progressPercent}%</Text>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
        </View>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => void loadHabits(false)}>
            <Text style={styles.retryText}>Qayta urinish</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && habits.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#3843FF" />
          <Text style={styles.mutedText}>Odatlar yuklanmoqda...</Text>
        </View>
      ) : (
        <FlatList
          data={habits}
          keyExtractor={(item: Habit) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadHabits(true)}
              tintColor="#3843FF"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Hozircha faol odatlar yo‘q</Text>
              <Text style={styles.mutedText}>
                Birinchi odatingizni qo‘shib, kunlik streakni boshlang.
              </Text>
            </View>
          }
          renderItem={({ item }: { item: Habit }) => {
            const isBusy = busyHabitId === item.id;
            const isSkipped = item.todayStatus === 'skipped';
            return (
              <TouchableOpacity
                style={styles.habitCard}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate('HabitDetail', { habitId: item.id })
                }
              >
                <View style={styles.habitTop}>
                  <View
                    style={[styles.colorBar, { backgroundColor: item.color }]}
                  />
                  <View style={styles.habitInfo}>
                    <Text style={styles.habitName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.habitMeta}>
                      {item.category} · ⏰ {item.reminderTime} · 🔥{' '}
                      {item.currentStreak} kun
                    </Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[
                      styles.doneBtn,
                      item.doneToday && styles.doneBtnActive,
                    ]}
                    disabled={isBusy}
                    onPress={() => void handleToggleToday(item)}
                  >
                    <Text
                      style={[
                        styles.doneBtnText,
                        item.doneToday && styles.doneBtnTextActive,
                      ]}
                    >
                      {isBusy
                        ? '...'
                        : item.doneToday
                        ? '✓ Bajarildi (Bekor qilish)'
                        : isSkipped
                        ? 'Bekor qilish'
                        : 'Bajardim'}
                    </Text>
                  </TouchableOpacity>

                  {!item.doneToday && !isSkipped && (
                    <TouchableOpacity
                      style={styles.skipBtn}
                      disabled={isBusy}
                      onPress={() => void handleSkipToday(item)}
                    >
                      <Text style={styles.skipBtnText}>O‘tkazdim</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  greetingBlock: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 13 },
  weekStrip: { flexDirection: 'row', gap: 7, paddingHorizontal: 16, marginBottom: 13 },
  weekDay: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 13,
    paddingVertical: 9,
  },
  weekDayToday: { borderColor: '#3843FF', backgroundColor: '#EEF0FF' },
  weekDayNumber: { color: '#0F172A', fontSize: 15, fontWeight: '800' },
  weekDayLabel: { color: '#94A3B8', fontSize: 9, fontWeight: '700', marginTop: 3 },
  weekDayTextToday: { color: '#3843FF' },
  headerCard: {
    backgroundColor: '#3843FF',
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 17,
    borderRadius: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  headerTitleCol: { flex: 1 },
  greeting: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  dateText: { fontSize: 12, color: '#64748B', marginTop: 5 },
  progressHeading: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', lineHeight: 20 },
  progressBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressLabel: { fontSize: 12, color: 'rgba(255,255,255,0.85)', fontWeight: '600', marginTop: 5 },
  progressValue: { fontSize: 12, color: '#FFFFFF', fontWeight: '800' },
  progressTrack: {
    height: 9,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#FFFFFF' },
  errorBanner: {
    margin: 12,
    padding: 12,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: { color: '#B91C1C', fontSize: 13, flex: 1, marginRight: 8 },
  retryText: { color: '#991B1B', fontWeight: '700', fontSize: 13 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  mutedText: { fontSize: 13, color: '#64748B', textAlign: 'center' },
  listContent: { padding: 16, paddingTop: 10, paddingBottom: 26, gap: 11 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  habitCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#182044',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  habitTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  colorBar: { width: 6, height: 40, borderRadius: 4, marginTop: 2 },
  habitInfo: { flex: 1 },
  habitName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  habitMeta: { fontSize: 11, color: '#7A8094', marginTop: 5 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  doneBtn: {
    flex: 1,
    backgroundColor: '#3843FF',
    borderWidth: 1,
    borderColor: '#3843FF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  doneBtnActive: { backgroundColor: '#22C55E', borderColor: '#22C55E' },
  doneBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  doneBtnTextActive: { color: '#FFFFFF' },
  skipBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtnText: { fontSize: 13, fontWeight: '700', color: '#475569' },
});
