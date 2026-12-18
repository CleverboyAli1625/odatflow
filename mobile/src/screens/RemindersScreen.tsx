import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { mobileApi } from '../api/client';
import type { Reminder } from '../types/habit';

export function RemindersScreen() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadReminders = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await mobileApi.getReminders();
      setReminders(result.reminders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eslatmalarni yuklab bo‘lmadi');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadReminders();
    }, [loadReminders])
  );

  const handleMarkRead = async (id: number) => {
    try {
      await mobileApi.markReminderRead(id);
      setReminders((current) =>
        current.map((reminder) =>
          reminder.id === id ? { ...reminder, isRead: true } : reminder
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eslatmani yangilab bo‘lmadi');
    }
  };

  const handleMarkAllRead = async () => {
    setBusy(true);
    setError(null);
    try {
      await mobileApi.markAllRemindersRead();
      setReminders((current) =>
        current.map((reminder) => ({ ...reminder, isRead: true }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eslatmalarni yangilab bo‘lmadi');
    } finally {
      setBusy(false);
    }
  };

  const handleTestReminder = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const reminder = await mobileApi.sendTestReminder();
      setReminders((current) => [reminder, ...current]);
      setNotice('Sinov eslatmasi muvaffaqiyatli yuborildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test eslatma yuborilmadi');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckDue = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await mobileApi.checkDueReminders();
      setReminders(result.reminders);
      setNotice(
        result.createdCount > 0
          ? `${result.createdCount} ta yangi eslatma yaratildi.`
          : 'Hozircha muddati kelgan yangi eslatmalar yo‘q.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Eslatmalarni tekshirishda xatolik yuz berdi'
      );
    } finally {
      setBusy(false);
    }
  };

  const unreadCount = reminders.filter((reminder) => !reminder.isRead).length;

  if (loading && reminders.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3843FF" />
        <Text style={styles.loadingText}>Eslatmalar yuklanmoqda...</Text>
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
          onRefresh={() => void loadReminders(true)}
          tintColor="#3843FF"
        />
      }
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Text style={styles.bell}>♢</Text>
        </View>
        <Text style={styles.eyebrow}>ESLATMALAR</Text>
        <Text style={styles.title}>Muhim narsalarni unutmang.</Text>
        <Text style={styles.subtitle}>
          Odatlaringiz va kundalik rejangiz bo‘yicha bildirishnomalar shu yerda.
        </Text>
        <View style={styles.heroFooter}>
          <Text style={styles.unreadNumber}>{unreadCount}</Text>
          <Text style={styles.unreadLabel}>o‘qilmagan eslatma</Text>
        </View>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => void loadReminders()}>
            <Text style={styles.retry}>Qayta urinish</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {notice ? (
        <View style={styles.noticeCard}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      <View style={styles.toolbar}>
        <TouchableOpacity
          disabled={busy}
          style={styles.toolbarButton}
          onPress={() => void handleCheckDue()}
        >
          <Text style={styles.toolbarButtonText}>Muddatini tekshirish</Text>
        </TouchableOpacity>
        <TouchableOpacity
          disabled={busy}
          style={styles.toolbarButton}
          onPress={() => void handleTestReminder()}
        >
          <Text style={styles.toolbarButtonText}>Sinov eslatmasi</Text>
        </TouchableOpacity>
        {unreadCount > 0 ? (
          <TouchableOpacity
            disabled={busy}
            style={[styles.toolbarButton, styles.markAllButton]}
            onPress={() => void handleMarkAllRead()}
          >
            <Text style={[styles.toolbarButtonText, styles.markAllText]}>
              Barchasini o‘qilgan qilish
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Barcha eslatmalar</Text>
          <Text style={styles.sectionSubtitle}>{reminders.length} ta xabar</Text>
        </View>
      </View>

      {reminders.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>✦</Text>
          <Text style={styles.emptyTitle}>Hozircha eslatma yo‘q</Text>
          <Text style={styles.emptyText}>
            Yangi eslatmalar kelganda shu bo‘limda ko‘rinadi.
          </Text>
        </View>
      ) : (
        reminders.map((reminder) => (
          <View
            key={reminder.id}
            style={[styles.reminderCard, !reminder.isRead && styles.unreadCard]}
          >
            <View style={styles.reminderTop}>
              <View style={styles.reminderIcon}>
                <Text style={styles.reminderIconText}>
                  {reminder.isRead ? '✓' : '•'}
                </Text>
              </View>
              <View style={styles.reminderCopy}>
                <Text style={styles.reminderTitle}>{reminder.title}</Text>
                <Text style={styles.reminderTime}>
                  {reminder.scheduledTime}  ·  {reminder.date}
                </Text>
              </View>
              {!reminder.isRead ? <View style={styles.unreadDot} /> : null}
            </View>
            <Text style={styles.message}>{reminder.message}</Text>
            {reminder.habitName ? (
              <Text style={styles.habitLabel}>Odat: {reminder.habitName}</Text>
            ) : null}
            {!reminder.isRead ? (
              <TouchableOpacity
                style={styles.markReadButton}
                onPress={() => void handleMarkRead(reminder.id)}
              >
                <Text style={styles.markReadText}>O‘qildi deb belgilash</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ))
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  content: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#F6F9FF',
  },
  loadingText: { color: '#64748B', fontSize: 13 },
  hero: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: 18 },
  heroIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: '#EEF0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  bell: { color: '#3843FF', fontSize: 25, fontWeight: '800' },
  eyebrow: { color: '#3843FF', fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  title: { color: '#0F172A', fontSize: 22, lineHeight: 28, fontWeight: '700', marginTop: 7 },
  subtitle: { color: '#64748B', fontSize: 12, lineHeight: 19, marginTop: 8 },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  unreadNumber: { color: '#3843FF', fontSize: 21, fontWeight: '800' },
  unreadLabel: { color: '#64748B', fontSize: 12 },
  errorCard: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    marginTop: 12,
  },
  errorText: { color: '#BE123C', fontSize: 13 },
  retry: { color: '#9F1239', fontWeight: '800', marginTop: 8 },
  noticeCard: {
    backgroundColor: '#ECFDF3',
    borderWidth: 1,
    borderColor: '#CBEFD8',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  noticeText: { color: '#166534', fontSize: 12, fontWeight: '600' },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  toolbarButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  toolbarButtonText: { color: '#334155', fontSize: 10, fontWeight: '700' },
  markAllButton: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  markAllText: { color: '#FFFFFF' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 23,
    marginBottom: 12,
  },
  sectionTitle: { color: '#0F172A', fontSize: 18, fontWeight: '700' },
  sectionSubtitle: { color: '#64748B', fontSize: 11, marginTop: 4 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIcon: { color: '#3843FF', fontSize: 30 },
  emptyTitle: { color: '#0F172A', fontSize: 15, fontWeight: '700', marginTop: 9 },
  emptyText: { color: '#64748B', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  reminderCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  unreadCard: { borderColor: '#D9D7FF', backgroundColor: '#FEFEFF' },
  reminderTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reminderIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#EEF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderIconText: { color: '#3843FF', fontSize: 19, fontWeight: '800' },
  reminderCopy: { flex: 1 },
  reminderTitle: { color: '#0F172A', fontSize: 13, fontWeight: '700' },
  reminderTime: { color: '#64748B', fontSize: 10, marginTop: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3843FF' },
  message: { color: '#475569', fontSize: 12, lineHeight: 18, marginTop: 11 },
  habitLabel: { color: '#3843FF', fontSize: 11, fontWeight: '700', marginTop: 7 },
  markReadButton: { alignSelf: 'flex-start', marginTop: 10 },
  markReadText: { color: '#3843FF', fontSize: 11, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
