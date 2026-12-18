import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { mobileApi } from '../api/client';
import type { StatsSummaryResponse } from '../types/habit';

export function StatsRemindersScreen() {
  const [summary, setSummary] = useState<StatsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setSummary(await mobileApi.getSummaryStats());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Ma’lumotlarni yuklab bo‘lmadi'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  if (loading && !summary) {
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
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadData(true)}
          tintColor="#3843FF"
        />
      }
    >
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>SIZNING RIVOJLANISHINGIZ</Text>
        <Text style={styles.heroTitle}>Har kuni — yangi imkoniyat.</Text>
        <View style={styles.heroProgressRow}>
          <Text style={styles.heroPercent}>
            {summary?.completionRateToday ?? 0}%
          </Text>
          <Text style={styles.heroCaption}>bugungi odatlar bajarildi</Text>
        </View>
        <View style={styles.heroTrack}>
          <View
            style={[
              styles.heroFill,
              {
                width: `${Math.min(100, Math.max(0, summary?.completionRateToday ?? 0))}%`,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>{summary?.totalHabits ?? 0}</Text>
          <Text style={styles.kpiLabel}>Faol odatlar</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>
            {summary?.doneTodayCount ?? 0}/{summary?.totalHabits ?? 0}
          </Text>
          <Text style={styles.kpiLabel}>Bugun bajarildi</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>🔥 {summary?.activeStreaks ?? 0}</Text>
          <Text style={styles.kpiLabel}>Faol streak</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.sectionTitle}>Haftalik faollik</Text>
            <Text style={styles.muted}>Oxirgi 7 kun</Text>
          </View>
          <Text style={styles.chartLegend}>Bajarilgan odatlar</Text>
        </View>
        {summary?.last7Days?.length ? (
          <View style={styles.chart}>
            {summary.last7Days.map((day) => {
              const rate = day.total > 0 ? day.completed / day.total : 0;
              return (
                <View key={day.date} style={styles.chartColumn}>
                  <Text style={styles.chartValue}>
                    {day.completed}/{day.total}
                  </Text>
                  <View style={styles.chartTrack}>
                    <View
                      style={[
                        styles.chartBar,
                        { height: `${Math.max(rate > 0 ? 9 : 3, rate * 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.chartDay}>{day.label}</Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.muted}>Haftalik statistika hozircha mavjud emas</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Odatlar bo‘yicha bajarilish</Text>
        {summary?.habitBreakdown?.length ? (
          summary.habitBreakdown.map((item) => (
            <View key={item.id} style={styles.habitStatItem}>
              <View style={styles.habitStatRow}>
                <View style={styles.habitNameRow}>
                  <View
                    style={[styles.colorDot, { backgroundColor: item.color }]}
                  />
                  <Text style={styles.habitName} numberOfLines={1}>
                    {item.name}
                  </Text>
                </View>
                <Text style={styles.habitScore}>{item.doneLast7Days}/7 kun</Text>
              </View>
              <View style={styles.habitTrack}>
                <View
                  style={[
                    styles.habitFill,
                    {
                      backgroundColor: item.color,
                      width: `${Math.min(100, (item.doneLast7Days / 7) * 100)}%`,
                    },
                  ]}
                />
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.muted}>Statistika uchun odat qo‘shing</Text>
        )}
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  content: { padding: 16, gap: 12, paddingBottom: 30 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6F9FF',
  },
  errorBox: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 14,
    padding: 12,
  },
  errorText: { color: '#BE123C', fontSize: 13 },
  hero: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 17,
  },
  heroEyebrow: {
    color: '#3843FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: '#0F172A',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 7,
  },
  heroProgressRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 16,
  },
  heroPercent: { color: '#3843FF', fontSize: 29, fontWeight: '800' },
  heroCaption: { color: '#64748B', fontSize: 12 },
  heroTrack: {
    height: 8,
    backgroundColor: '#EEF0FF',
    borderRadius: 99,
    overflow: 'hidden',
    marginTop: 8,
  },
  heroFill: { height: '100%', backgroundColor: '#3843FF', borderRadius: 99 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiVal: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  kpiLabel: { fontSize: 10, color: '#64748B', marginTop: 4, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 5,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  chartLegend: { color: '#64748B', fontSize: 10, fontWeight: '600' },
  chart: { flexDirection: 'row', gap: 6, height: 122, alignItems: 'flex-end' },
  chartColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  chartValue: { color: '#64748B', fontSize: 9, marginBottom: 5 },
  chartTrack: {
    width: '70%',
    height: 82,
    justifyContent: 'flex-end',
    backgroundColor: '#EEF0FF',
    borderRadius: 8,
    overflow: 'hidden',
  },
  chartBar: {
    width: '100%',
    backgroundColor: '#3843FF',
    borderRadius: 8,
    minHeight: 3,
  },
  chartDay: { color: '#64748B', fontSize: 9, marginTop: 6 },
  habitStatItem: { marginTop: 4, marginBottom: 11 },
  habitStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  habitNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, marginRight: 8 },
  colorDot: { width: 9, height: 9, borderRadius: 5 },
  habitName: { fontSize: 13, color: '#33364B', fontWeight: '700', flex: 1 },
  habitScore: { fontSize: 11, color: '#3843FF', fontWeight: '800' },
  habitTrack: { height: 6, borderRadius: 99, backgroundColor: '#F1F2F6', overflow: 'hidden' },
  habitFill: { height: '100%', borderRadius: 99 },
  muted: { fontSize: 12, color: '#64748B' },
});
