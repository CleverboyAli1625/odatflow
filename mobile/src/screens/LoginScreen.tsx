import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { checkServerHealth } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginScreen() {
  const { apiUrl, updateApiUrl, resetApiUrl, demoLogin, login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverInput, setServerInput] = useState(apiUrl);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverStatus, setServerStatus] = useState<string | null>(null);
  const [checkingServer, setCheckingServer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setServerInput(apiUrl);
  }, [apiUrl]);

  const applyServerUrl = async () => {
    const saved = await updateApiUrl(serverInput);
    setServerInput(saved);
    setServerStatus(`Manzil saqlandi: ${saved}`);
  };

  const handleTestServer = async () => {
    setCheckingServer(true);
    setServerStatus(null);
    try {
      const res = await checkServerHealth(serverInput);
      const saved = await updateApiUrl(serverInput);
      setServerInput(saved);
      setServerStatus(
        res.ok
          ? `Serverga ulanish muvaffaqiyatli (${res.timezone ?? 'Asia/Tashkent'})`
          : 'Server javob berdi, lekin ok=false'
      );
    } catch {
      setServerStatus(
        `Serverga ulanib bo‘lmadi (${serverInput}). Cloudflare/server manzilini va internetni tekshiring.`
      );
    } finally {
      setCheckingServer(false);
    }
  };

  const handleResetUrl = async () => {
    const def = await resetApiUrl();
    setServerInput(def);
    setServerStatus(`Standart manzil tiklandi: ${def}`);
  };

  const handleSubmit = async () => {
    setError(null);
    if (mode === 'register' && name.trim().length < 2) {
      setError('Ism kamida 2 ta belgidan iborat bo‘lishi kerak');
      return;
    }
    if (!email.includes('@')) {
      setError('To‘g‘ri email manzilini kiriting');
      return;
    }
    if (password.length < 6) {
      setError('Parol kamida 6 ta belgidan iborat bo‘lishi kerak');
      return;
    }

    setSubmitting(true);
    try {
      await updateApiUrl(serverInput);
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setShowServerConfig(true);
      setError(
        err instanceof Error ? err.message : 'Kirishda xatolik yuz berdi'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setServerStatus(null);
    setSubmitting(true);
    try {
      await updateApiUrl(serverInput);
      let health: Awaited<ReturnType<typeof checkServerHealth>>;
      try {
        health = await checkServerHealth(serverInput);
      } catch {
        setShowServerConfig(true);
        throw new Error(
          `Serverga ulanib bo‘lmadi (${serverInput}). Server manzili o‘zgargan bo‘lsa quyida yangi URL ni kiriting.`
        );
      }
      if (!health.ok) {
        throw new Error('Backend javob berdi, lekin server holati tayyor emas.');
      }
      await demoLogin();
    } catch (err) {
      setShowServerConfig(true);
      setError(
        err instanceof Error ? err.message : 'Demo hisobga kirib bo‘lmadi'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandBox}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>O</Text>
          </View>
          <Text style={styles.brandEyebrow}>KUNLIK O‘SISH SARI</Text>
          <Text style={styles.brandTitle}>OdatFlow</Text>
          <Text style={styles.brandSubtitle}>
            Yaxshi odatlar. Kichik qadamlar. Katta natijalar.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.modeSwitch}>
            <TouchableOpacity
              style={[
                styles.modeBtn,
                mode === 'login' && styles.modeBtnActive,
              ]}
              onPress={() => {
                setMode('login');
                setError(null);
              }}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  mode === 'login' && styles.modeBtnTextActive,
                ]}
              >
                Kirish
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modeBtn,
                mode === 'register' && styles.modeBtnActive,
              ]}
              onPress={() => {
                setMode('register');
                setError(null);
              }}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  mode === 'register' && styles.modeBtnTextActive,
                ]}
              >
                Ro‘yxatdan o‘tish
              </Text>
            </TouchableOpacity>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {mode === 'register' && (
            <View style={styles.field}>
              <Text style={styles.label}>Ismingiz</Text>
              <TextInput
                style={styles.input}
                placeholder="Masalan: Jasur"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email manzili</Text>
            <TextInput
              style={styles.input}
              placeholder="talaba@odatflow.uz"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Parol</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, submitting && styles.disabledBtn]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {mode === 'login' ? 'Kirish' : 'Hisob yaratish'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.demoBtn, submitting && styles.disabledBtn]}
            onPress={handleDemo}
            disabled={submitting}
          >
            <Text style={styles.demoBtnText}>
              {submitting ? 'Ulanmoqda...' : 'Demo hisob bilan kirish'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.serverToggle}
          onPress={() => setShowServerConfig((v) => !v)}
        >
          <Text style={styles.serverToggleTitle}>
            ⚙  Server manzilini o‘zgartirish
          </Text>
          <Text style={styles.serverToggleText} numberOfLines={1}>
            {apiUrl}
          </Text>
        </TouchableOpacity>

        {showServerConfig && (
          <View style={styles.serverCard}>
            <Text style={styles.label}>Backend Server URL (qo‘lda kiritish)</Text>
            <TextInput
              style={styles.input}
              value={serverInput}
              onChangeText={setServerInput}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="https://xxxx.trycloudflare.com"
            />
            <Text style={styles.hint}>
              Server yoki Cloudflare manzili o‘zgarsa yangi URL ni kiriting (masalan:
              https://xxxx.trycloudflare.com yoki http://192.168.x.x:4000).
            </Text>
            {serverStatus && (
              <Text style={styles.serverStatusText}>{serverStatus}</Text>
            )}
            <View style={styles.serverBtnRow}>
              <TouchableOpacity
                style={[styles.saveUrlBtn, styles.serverBtnFlex]}
                onPress={() => void applyServerUrl()}
              >
                <Text style={styles.saveUrlText}>Saqlash</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.testUrlBtn, styles.serverBtnFlex]}
                onPress={() => void handleTestServer()}
                disabled={checkingServer}
              >
                <Text style={styles.testUrlText}>
                  {checkingServer ? 'Tekshirilmoqda...' : 'Tekshirish'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.resetUrlBtn}
                onPress={() => void handleResetUrl()}
              >
                <Text style={styles.resetUrlText}>Tiklash</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F9FF' },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 24,
  },
  brandBox: { alignItems: 'center', marginBottom: 24 },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: '#3843FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#3843FF',
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  logoText: { color: '#FFFFFF', fontSize: 30, fontWeight: '800' },
  brandEyebrow: {
    fontSize: 10,
    color: '#3843FF',
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 5,
  },
  brandTitle: { fontSize: 30, fontWeight: '800', color: '#0F172A' },
  brandSubtitle: {
    fontSize: 13,
    color: '#777D91',
    marginTop: 6,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 13,
    padding: 4,
    marginBottom: 19,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  modeBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
  },
  modeBtnText: { fontSize: 13, fontWeight: '700', color: '#858B9D' },
  modeBtnTextActive: { color: '#3843FF' },
  errorBox: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: '#BE123C', fontSize: 13, lineHeight: 19 },
  field: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '800', color: '#44485D', marginBottom: 7 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    color: '#0F172A',
  },
  primaryBtn: {
    backgroundColor: '#3843FF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 7,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  demoBtn: {
    marginTop: 11,
    borderWidth: 1,
    borderColor: '#3843FF',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: '#EEF0FF',
  },
  demoBtnText: { color: '#3843FF', fontSize: 13, fontWeight: '800' },
  disabledBtn: { opacity: 0.6 },
  serverToggle: {
    marginTop: 16,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  serverToggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3843FF',
    textAlign: 'center',
  },
  serverToggleText: {
    fontSize: 11,
    color: '#70768B',
    textAlign: 'center',
    marginTop: 2,
  },
  serverCard: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  hint: { fontSize: 11, color: '#777D91', lineHeight: 17, marginTop: 6, marginBottom: 8 },
  serverStatusText: {
    fontSize: 12,
    color: '#3843FF',
    fontWeight: '700',
    marginBottom: 8,
  },
  serverBtnRow: { flexDirection: 'row', gap: 8 },
  serverBtnFlex: { flex: 1 },
  saveUrlBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  saveUrlText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  testUrlBtn: {
    backgroundColor: '#EEF0FF',
    borderWidth: 1,
    borderColor: '#3843FF',
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  testUrlText: { color: '#3843FF', fontSize: 12, fontWeight: '800' },
  resetUrlBtn: {
    backgroundColor: '#F1F2F6',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  resetUrlText: { color: '#646B80', fontSize: 11, fontWeight: '700' },
});
