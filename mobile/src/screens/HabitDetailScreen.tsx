import { useFocusEffect, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { mobileApi } from '../api/client';
import type { HabitStatsResponse, HabitWithCheckIns } from '../types/habit';
import { build30DayCalendar, getTashkentDateISO } from '../utils/tashkentDate';
import type { RootStackParamList } from './TodayScreen';

interface Props {
  navigation: NativeStackNavigationProp<RootStackParamList, 'HabitDetail'>;
  route: RouteProp<RootStackParamList, 'HabitDetail'>;
}

export function HabitDetailScreen({ navigation, route }: Props) {
  const { habitId } = route.params;
  const [habit, setHabit] = useState<HabitWithCheckIns | null>(null);
  const [stats, setStats] = useState<HabitStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [habitData, statsData] = await Promise.all([
        mobileApi.getHabit(habitId),
        mobileApi.getHabitStats(habitId),
      ]);
      setHabit(habitData);
      setStats(statsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Odat tafsilotini yuklab bo‘lmadi'
      );
    } finally {
      setLoading(false);
    }
  }, [habitId]);

  useFocusEffect(
    useCallback(() => {
      void loadDetail();
    }, [loadDetail])
  );

  const calendarDays = useMemo(() => {
    if (!habit) return [];
    return build30DayCalendar(habit.checkIns, getTashkentDateISO(), 30);
  }, [habit]);

  const confirmDelete = () => {
    Alert.alert(
      'Odatni o‘chirish',
      'Bu odat va uning barcha check-in yozuvlari o‘chiriladi. Davom etasizmi?',
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: 'O‘chirish',
          style: 'destructive',
          onPress: async () => {
            try {
              await mobileApi.deleteHabit(habitId);
              navigation.goBack();
            } catch (err) {
              setError(
                err instanceof Error ? err.message : 'O‘chirishda xatolik'
              );
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color="#3843FF" />
      </View>
    );
  }

  if (error || !habit) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.errorText}>{error ?? 'Odat topilmadi'}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => void loadDetail()}>
          <Text style={styles.retryText}>Qayta urinish</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.titleRow}>
          <View style={[styles.dot, { backgroundColor: habit.color }]} />
          <Text style={styles.title}>{habit.name}</Text>
        </View>
        {habit.description ? (
          <Text style={styles.desc}>{habit.description}</Text>
        ) : null}
        <Text style={styles.meta}>
          {habit.category} · ⏰ {habit.reminderTime}
        </Text>

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate('HabitForm', { habitId })}
          >
            <Text style={styles.editBtnText}>Tahrirlash</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
            <Text style={styles.deleteBtnText}>O‘chirish</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>🔥 {stats?.currentStreak ?? 0}</Text>
          <Text style={styles.kpiLabel}>Joriy streak</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>{stats?.longestStreak ?? 0}</Text>
          <Text style={styles.kpiLabel}>Eng uzun</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>{stats?.completionRate30d ?? 0}%</Text>
          <Text style={styles.kpiLabel}>30 kun foizi</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Oxirgi 30 kunlik kalendar</Text>
        <View style={styles.calendarGrid}>
          {calendarDays.map((day) => {
            const bg =
              day.status === 'completed'
                ? habit.color
                : day.status === 'skipped'
                ? '#FDE68A'
                : '#E2E8F0';
            const fg = day.status === 'completed' ? '#FFFFFF' : '#475569';
            return (
              <View
                key={day.date}
                style={[styles.dayCell, { backgroundColor: bg }]}
              >
                <Text style={[styles.dayText, { color: fg }]}>
                  {day.dayNumber}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>
          Check-in tarixi ({habit.checkIns.length})
        </Text>
        {habit.checkIns.length === 0 ? (
          <Text style={styles.muted}>Hali check-in yozuvlari yo‘q</Text>
        ) : (
          habit.checkIns.slice(0, 15).map((item) => (
            <View key={item.id} style={styles.historyRow}>
              <Text style={styles.historyDate}>{item.date}</Text>
              <Text style={styles.historyStatus}>
                {item.status === 'completed' ? '✓ Bajarildi' : 'O‘tkazildi'}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  content: { padding: 14, gap: 12, paddingBottom: 30 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 12,
  },
  errorText: { color: '#B91C1C', fontSize: 14, textAlign: 'center' },
  retryBtn: {
    backgroundColor: '#3843FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 14, height: 14, borderRadius: 4 },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A', flex: 1 },
  desc: { fontSize: 14, color: '#475569', marginTop: 8 },
  meta: { fontSize: 12, color: '#64748B', marginTop: 8 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  editBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  editBtnText: { fontWeight: '700', color: '#0F172A', fontSize: 13 },
  deleteBtn: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  deleteBtnText: { fontWeight: '700', color: '#B91C1C', fontSize: 13 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiVal: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  kpiLabel: { fontSize: 11, color: '#64748B', marginTop: 2 },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dayCell: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 12, fontWeight: '700' },
  muted: { fontSize: 13, color: '#64748B' },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  historyDate: { fontSize: 13, color: '#334155', fontWeight: '600' },
  historyStatus: { fontSize: 13, color: '#059669', fontWeight: '600' },
});
