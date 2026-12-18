import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { checkServerHealth } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function ProfileScreen() {
  const { user, apiUrl, updateApiUrl, resetApiUrl, logout, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [reminderTime, setReminderTime] = useState(
    user?.dailyReminderTime ?? '08:30'
  );
  const [remindersEnabled, setRemindersEnabled] = useState(
    user?.remindersEnabled ?? true
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [serverInput, setServerInput] = useState(apiUrl);
  const [checkingServer, setCheckingServer] = useState(false);
  const [serverStatus, setServerStatus] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    setServerInput(apiUrl);
  }, [apiUrl]);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setReminderTime(user.dailyReminderTime);
    setRemindersEnabled(user.remindersEnabled);
  }, [user]);

  const initials =
    user?.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'OF';

  const saveSettings = async () => {
    if (name.trim().length < 2) {
      setError('Ism kamida 2 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime.trim())) {
      setError('Eslatma vaqti HH:MM formatida bo‘lishi kerak.');
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await updateProfile({
        name: name.trim(),
        dailyReminderTime: reminderTime.trim(),
        remindersEnabled,
      });
      setNotice('Profil sozlamalari muvaffaqiyatli saqlandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profilni saqlab bo‘lmadi.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveServerUrl = async () => {
    setServerError(null);
    setServerStatus(null);
    if (!serverInput.trim()) {
      setServerError('Server manzilini kiriting (masalan: https://....trycloudflare.com)');
      return;
    }
    const saved = await updateApiUrl(serverInput);
    setServerInput(saved);
    setServerStatus(`Server manzili saqlandi: ${saved}`);
  };

  const handleTestServerUrl = async () => {
    setCheckingServer(true);
    setServerError(null);
    setServerStatus(null);
    try {
      const res = await checkServerHealth(serverInput);
      const saved = await updateApiUrl(serverInput);
      setServerInput(saved);
      if (res.ok) {
        setServerStatus(`Ulanish muvaffaqiyatli va saqlandi (${res.timezone ?? 'Asia/Tashkent'})`);
      } else {
        setServerError('Server javob berdi, lekin holat ok=false');
      }
    } catch {
      setServerError(
        `Serverga ulanib bo‘lmadi (${serverInput.trim() || apiUrl}). Manzil to‘g‘riligini va internetni tekshiring.`
      );
    } finally {
      setCheckingServer(false);
    }
  };

  const handleResetServerUrl = async () => {
    setServerError(null);
    const def = await resetApiUrl();
    setServerInput(def);
    setServerStatus(`Standart manzil tiklandi: ${def}`);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.pageHeading}>
        <Text style={styles.title}>Profil va sozlamalar</Text>
        <Text style={styles.subtitle}>
          Shaxsiy hisob, kunlik eslatmalar va ilova ma’lumotlari
        </Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.profileTop}>
          <View style={styles.avatar}>
            <Text style={styles.initials}>{initials}</Text>
          </View>
          <View style={styles.identity}>
            <Text style={styles.name}>{user?.name ?? 'OdatFlow foydalanuvchisi'}</Text>
            <Text style={styles.email}>{user?.email ?? 'Email mavjud emas'}</Text>
            <Text style={styles.roleText}>
              {user?.role === 'admin' ? 'Administrator' : 'Talaba'}
            </Text>
          </View>
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.summaryPill}>
            <Text style={styles.summaryLabel}>Kunlik eslatma</Text>
            <Text style={styles.summaryValue}>
              {user?.dailyReminderTime ?? '08:30'}
            </Text>
          </View>
          <View style={[styles.summaryPill, styles.streakPill]}>
            <Text style={styles.summaryLabel}>Eslatmalar</Text>
            <Text style={styles.summaryValue}>
              {user?.remindersEnabled ? 'Yoqilgan' : 'O‘chirilgan'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.detailsCard}>
        <Text style={styles.sectionTitle}>Sozlamalar</Text>
        <Text style={styles.formLabel}>Ismingiz</Text>
        <TextInput
          accessibilityLabel="Ismingiz"
          style={styles.input}
          value={name}
          onChangeText={setName}
          maxLength={80}
        />
        <Text style={styles.formLabel}>Kunlik eslatma vaqti (Asia/Tashkent)</Text>
        <TextInput
          accessibilityLabel="Kunlik eslatma vaqti"
          style={[styles.input, styles.timeInput]}
          value={reminderTime}
          onChangeText={setReminderTime}
          keyboardType="numbers-and-punctuation"
          placeholder="08:30"
          maxLength={5}
        />
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <Text style={styles.switchTitle}>Kunlik eslatmalarni yoqish</Text>
            <Text style={styles.connectionNote}>
              Belgilangan vaqtda kundalik bildirishnomalar yaratiladi.
            </Text>
          </View>
          <Switch
            value={remindersEnabled}
            onValueChange={setRemindersEnabled}
            trackColor={{ false: '#CBD5E1', true: '#3843FF' }}
            thumbColor="#FFFFFF"
          />
        </View>
        {error ? <Text style={styles.formError}>{error}</Text> : null}
        {notice ? <Text style={styles.formNotice}>{notice}</Text> : null}
        <TouchableOpacity
          accessibilityRole="button"
          disabled={saving}
          style={[styles.saveButton, saving && styles.disabled]}
          onPress={() => void saveSettings()}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>O‘zgarishlarni saqlash</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.detailsCard}>
        <Text style={styles.sectionTitle}>Server manzili (Cloudflare / API)</Text>
        <Text style={styles.detailLabel}>Joriy faol server</Text>
        <Text selectable style={styles.serverUrl}>{apiUrl || 'Kiritilmagan'}</Text>
        <Text style={styles.formLabel}>Yangi server manzilini qo‘lda kiritish</Text>
        <TextInput
          accessibilityLabel="Backend server manzili"
          style={styles.input}
          value={serverInput}
          onChangeText={setServerInput}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://xxxx.trycloudflare.com"
        />
        <Text style={styles.connectionNote}>
          Cloudflare Tunnel yoki server manzili o‘zgarganda yangi URL ni shu yerga
          kiriting va «Tekshirish» yoki «Saqlash» tugmasini bosing.
        </Text>
        {serverError ? <Text style={styles.formError}>{serverError}</Text> : null}
        {serverStatus ? <Text style={styles.formNotice}>{serverStatus}</Text> : null}
        <View style={styles.serverBtnRow}>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.serverPrimaryBtn, styles.serverBtnFlex]}
            onPress={() => void handleSaveServerUrl()}
          >
            <Text style={styles.serverPrimaryText}>Saqlash</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.serverTestBtn, styles.serverBtnFlex, checkingServer && styles.disabled]}
            onPress={() => void handleTestServerUrl()}
            disabled={checkingServer}
          >
            <Text style={styles.serverTestText}>
              {checkingServer ? 'Tekshirilmoqda...' : 'Tekshirish'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.serverResetBtn}
            onPress={() => void handleResetServerUrl()}
          >
            <Text style={styles.serverResetText}>Tiklash</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        style={styles.logoutButton}
        onPress={() => void logout()}
      >
        <Text style={styles.logoutIcon}>↪</Text>
        <Text style={styles.logoutText}>Hisobdan chiqish</Text>
      </TouchableOpacity>
      <Text style={styles.version}>OdatFlow · Kundalik odatlar kuzatuvchisi</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  content: { padding: 16, paddingBottom: 32 },
  pageHeading: { marginBottom: 14 },
  title: { color: '#0F172A', fontSize: 23, fontWeight: '800' },
  subtitle: { color: '#64748B', fontSize: 12, lineHeight: 18, marginTop: 5 },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  identity: { flex: 1 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3843FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#FFFFFF', fontSize: 21, fontWeight: '800' },
  name: { color: '#0F172A', fontSize: 17, fontWeight: '800' },
  email: { color: '#64748B', fontSize: 12, marginTop: 4 },
  roleText: { color: '#94A3B8', fontSize: 10, marginTop: 3 },
  summaryRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  summaryPill: {
    flex: 1,
    backgroundColor: '#EEF0FF',
    borderRadius: 12,
    padding: 11,
  },
  streakPill: { backgroundColor: '#F8FAFC' },
  summaryLabel: { color: '#64748B', fontSize: 10, fontWeight: '600' },
  summaryValue: { color: '#3843FF', fontSize: 14, fontWeight: '800', marginTop: 4 },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  sectionTitle: { color: '#0F172A', fontSize: 14, fontWeight: '800', marginBottom: 9 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F5',
  },
  lastDetailRow: { borderBottomWidth: 0, paddingBottom: 2 },
  detailLabel: { color: '#64748B', fontSize: 11 },
  detailValue: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  serverUrl: { color: '#3843FF', fontSize: 12, fontWeight: '700', marginTop: 7 },
  connectionNote: { color: '#64748B', fontSize: 11, lineHeight: 17, marginTop: 8 },
  formLabel: { color: '#0F172A', fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: '#0F172A',
    fontSize: 14,
  },
  timeInput: { width: 130 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 14,
    marginTop: 14,
  },
  switchCopy: { flex: 1 },
  switchTitle: { color: '#0F172A', fontSize: 12, fontWeight: '600' },
  formError: { color: '#B91C1C', fontSize: 12, marginTop: 10 },
  formNotice: { color: '#166534', fontSize: 12, marginTop: 10 },
  saveButton: {
    backgroundColor: '#3843FF',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 16,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  serverBtnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  serverBtnFlex: { flex: 1 },
  serverPrimaryBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  serverPrimaryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  serverTestBtn: {
    backgroundColor: '#EEF0FF',
    borderWidth: 1,
    borderColor: '#3843FF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  serverTestText: { color: '#3843FF', fontSize: 12, fontWeight: '800' },
  serverResetBtn: {
    backgroundColor: '#F1F2F6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  serverResetText: { color: '#646B80', fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 13,
    paddingVertical: 13,
    marginTop: 14,
  },
  logoutIcon: { color: '#BE123C', fontSize: 18, fontWeight: '800' },
  logoutText: { color: '#BE123C', fontSize: 13, fontWeight: '800' },
  version: { color: '#A0A5B3', fontSize: 10, textAlign: 'center', marginTop: 16 },
});
