import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { mobileApi } from '../api/client';
import type { Habit, HabitCategory } from '../types/habit';
import type { RootStackParamList } from './TodayScreen';

type HabitFilter = 'all' | HabitCategory;

const FILTERS: Array<{ key: HabitFilter; label: string }> = [
  { key: 'all', label: 'Barchasi' },
  { key: 'Salomatlik', label: 'Salomatlik' },
  { key: "Ta'lim", label: "Ta'lim" },
  { key: 'Ish', label: 'Ish' },
  { key: 'Sport', label: 'Sport' },
  { key: 'Shaxsiy', label: 'Shaxsiy' },
];

export function HabitsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [filter, setFilter] = useState<HabitFilter>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHabits = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setHabits(await mobileApi.getHabits(true));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Odatlarni yuklab bo‘lmadi');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadHabits();
    }, [loadHabits])
  );

  const filteredHabits = useMemo(
    () =>
      habits.filter((habit) => {
        if (habit.archived !== showArchived) return false;
        if (filter !== 'all' && habit.category !== filter) return false;
        return habit.name.toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase());
      }),
    [filter, habits, searchQuery, showArchived]
  );
  const activeCount = habits.filter((habit) => !habit.archived).length;
  const archivedCount = habits.length - activeCount;

  const toggleArchive = async (habit: Habit) => {
    try {
      await mobileApi.updateHabit(habit.id, { archived: !habit.archived });
      await loadHabits(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Arxiv holatini o‘zgartirib bo‘lmadi'
      );
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredHabits}
        keyExtractor={(habit) => String(habit.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadHabits(true)}
            tintColor="#3843FF"
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.hero}>
              <View style={styles.heroTop}>
                <View style={styles.heroCopy}>
                  <Text style={styles.eyebrow}>ODATLARIM</Text>
                  <Text style={styles.heroTitle}>Barcha odatlar</Text>
                </View>
                <View style={styles.totalBadge}>
                  <Text style={styles.totalNumber}>{habits.length}</Text>
                  <Text style={styles.totalLabel}>faol</Text>
                </View>
              </View>
              <Text style={styles.heroSubtitle}>
                Kategoriyalar bo‘yicha saralang yoki odatlaringizni boshqaring.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.addButton}
                onPress={() => navigation.navigate('HabitForm', {})}
              >
                <Text style={styles.addButtonText}>＋  Yangi odat</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>
                {showArchived ? 'Arxivlangan odatlar' : 'Faol odatlar'}
              </Text>
            </View>

            <View style={styles.archiveFilters}>
              <TouchableOpacity
                onPress={() => setShowArchived(false)}
                style={[
                  styles.archiveChip,
                  !showArchived && styles.archiveChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.archiveText,
                    !showArchived && styles.archiveTextActive,
                  ]}
                >
                  Faol odatlar ({activeCount})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowArchived(true)}
                style={[
                  styles.archiveChip,
                  showArchived && styles.archiveChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.archiveText,
                    showArchived && styles.archiveTextActive,
                  ]}
                >
                  Arxivlangan ({archivedCount})
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              accessibilityLabel="Odat nomi bo‘yicha qidirish"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Odat nomi bo‘yicha qidirish..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
            />

            <View style={styles.filters}>
              {FILTERS.map((item) => {
                const active = filter === item.key;
                return (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    key={item.key}
                    onPress={() => setFilter(item.key)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        active && styles.filterTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {error ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={() => void loadHabits()}>
                  <Text style={styles.retryText}>Qayta urinish</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color="#3843FF" />
              <Text style={styles.emptyTitle}>Odatlar yuklanmoqda</Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>✦</Text>
              <Text style={styles.emptyTitle}>
                {habits.length === 0
                  ? 'Hali odat qo‘shilmagan'
                  : showArchived
                    ? 'Arxivlangan odatlar topilmadi'
                    : 'Tanlangan kategoriyada odat yo‘q'}
              </Text>
              <Text style={styles.emptyText}>
                {habits.length === 0
                  ? 'Birinchi odatingizni yarating va kundalik rivojlanishni boshlang.'
                  : 'Boshqa kategoriyani tanlang yoki faol odatlarga qayting.'}
              </Text>
              {habits.length === 0 && !showArchived ? (
                <TouchableOpacity
                  style={styles.emptyButton}
                  onPress={() => navigation.navigate('HabitForm', {})}
                >
                  <Text style={styles.emptyButtonText}>Birinchi odatni yaratish</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )
        }
        renderItem={({ item }) => (
          <View style={styles.habitCard}>
            <View style={[styles.cardAccent, { backgroundColor: item.color }]} />
            <View style={styles.cardContent}>
              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.82}
                onPress={() =>
                  navigation.navigate('HabitDetail', { habitId: item.id })
                }
                style={styles.cardTop}
              >
                <View style={styles.habitIconWrap}>
                  <Text style={styles.habitIcon}>
                    {item.category === 'Sport'
                      ? '🏃'
                      : item.category === "Ta'lim"
                        ? '📚'
                        : item.category === 'Salomatlik'
                          ? '🌿'
                          : '✦'}
                  </Text>
                </View>
                <View style={styles.habitCopy}>
                  <Text style={styles.habitName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={styles.habitMeta}>
                    {item.category}  ·  {item.reminderTime}
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
              <View style={styles.cardBottom}>
                <View style={styles.streakPill}>
                  <Text style={styles.streakText}>🔥  {item.currentStreak} kun</Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    item.doneToday && styles.statusPillDone,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      item.doneToday && styles.statusTextDone,
                    ]}
                  >
                    {item.doneToday ? '✓  Bugun bajarildi' : 'Bugun rejalashtirilgan'}
                  </Text>
                </View>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('HabitForm', { habitId: item.id })
                  }
                  style={styles.cardAction}
                >
                  <Text style={styles.cardActionText}>Tahrirlash</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => void toggleArchive(item)}
                  style={styles.cardAction}
                >
                  <Text style={styles.cardActionText}>
                    {item.archived ? 'Tiklash' : 'Arxivlash'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  listContent: { padding: 18, paddingBottom: 32, flexGrow: 1 },
  hero: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 17,
    overflow: 'hidden',
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  heroCopy: { flex: 1 },
  eyebrow: {
    color: '#3843FF',
    letterSpacing: 1.8,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 10,
  },
  heroTitle: { color: '#0F172A', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  totalBadge: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: '#EEF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalNumber: { color: '#3843FF', fontSize: 21, fontWeight: '800' },
  totalLabel: { color: '#64748B', fontSize: 10, fontWeight: '600' },
  heroSubtitle: { color: '#64748B', fontSize: 12, lineHeight: 18, marginTop: 10 },
  addButton: {
    marginTop: 14,
    backgroundColor: '#3843FF',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  addButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  sectionHeading: { marginTop: 16, marginBottom: 10 },
  sectionTitle: { color: '#0F172A', fontSize: 18, fontWeight: '700' },
  archiveFilters: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: 4,
    padding: 4,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    marginTop: 16,
  },
  archiveChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 9 },
  archiveChipActive: { backgroundColor: '#FFFFFF' },
  archiveText: { color: '#64748B', fontSize: 10, fontWeight: '700' },
  archiveTextActive: { color: '#3843FF' },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: '#0F172A',
    fontSize: 12,
    marginBottom: 10,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 14 },
  filterChip: {
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  filterChipActive: { backgroundColor: '#3843FF', borderColor: '#3843FF' },
  filterText: { color: '#64748B', fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: '#FFFFFF' },
  errorCard: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    marginBottom: 12,
  },
  errorText: { color: '#BE123C', fontSize: 13 },
  retryText: { color: '#9F1239', fontWeight: '800', marginTop: 8 },
  habitCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 11,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.025,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardAccent: { width: 5 },
  cardContent: { flex: 1, padding: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  habitIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F8',
  },
  habitIcon: { fontSize: 19 },
  habitCopy: { flex: 1 },
  habitName: { color: '#0F172A', fontSize: 15, fontWeight: '700', lineHeight: 20 },
  habitMeta: { color: '#64748B', fontSize: 11, marginTop: 4 },
  chevron: { color: '#94A3B8', fontSize: 28, marginLeft: 2 },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 13,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cardAction: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  cardActionText: { color: '#475569', fontSize: 10, fontWeight: '700' },
  streakPill: {
    backgroundColor: '#FFF5E8',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  streakText: { color: '#B76516', fontSize: 11, fontWeight: '800' },
  statusPill: {
    backgroundColor: '#F1F2F6',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusPillDone: { backgroundColor: '#E5F8F0' },
  statusText: { color: '#777D90', fontSize: 10, fontWeight: '700' },
  statusTextDone: { color: '#15803D' },
  emptyState: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    marginTop: 6,
  },
  emptyIcon: { color: '#3843FF', fontSize: 34, marginBottom: 8 },
  emptyTitle: { color: '#0F172A', fontSize: 16, fontWeight: '700', marginTop: 9 },
  emptyText: { color: '#64748B', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 7 },
  emptyButton: {
    marginTop: 16,
    backgroundColor: '#3843FF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  emptyButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
