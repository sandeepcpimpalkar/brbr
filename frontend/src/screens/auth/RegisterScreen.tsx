import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { Platform } from 'react-native';
import { API_URL } from '../../utils/config';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../store/authSlice';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

// Removed: const API_URL = 'http://localhost:3000';

const ROLES = ['SHOP_ADMIN', 'BARBER'];

export default function RegisterScreen({ navigation }: Props) {
  const dispatch = useDispatch();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('SHOP_ADMIN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    if (!name || !mobile || !password) {
      setError('Name, mobile number, and password are required.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mobile, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      dispatch(loginSuccess({ user: data.user, token: data.token }));
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const roleLabels: Record<string, string> = {
    CUSTOMER: '👤 Customer',
    SHOP_ADMIN: '🏪 Shop Owner',
    BARBER: '💈 Barber',
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoIcon}>💈</Text>
          </View>
          <Text style={styles.appName}>Smart Barber</Text>
          <Text style={styles.tagline}>Create your account</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Register to get started</Text>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Role Selector */}
          <Text style={styles.label}>I am a...</Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.roleBtn, role === r && styles.roleBtnActive]}
                onPress={() => setRole(r)}
              >
                <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>
                  {roleLabels[r]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputWrap}>
              <Text style={styles.inputIcon}>👤</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor="#aaa"
                value={name}
                onChangeText={setName}
              />
            </View>
          </View>

          {/* Mobile */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Mobile Number</Text>
            <View style={styles.inputWrap}>
              <Text style={styles.inputIcon}>📱</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your mobile number"
                placeholderTextColor="#aaa"
                keyboardType="phone-pad"
                value={mobile}
                onChangeText={setMobile}
                maxLength={13}
              />
            </View>
          </View>

          {/* Email (optional) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email (optional)</Text>
            <View style={styles.inputWrap}>
              <Text style={styles.inputIcon}>✉️</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor="#aaa"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Text style={styles.inputIcon}>🔒</Text>
              <TextInput
                style={styles.input}
                placeholder="Create a password"
                placeholderTextColor="#aaa"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.registerBtn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.registerBtnText}>Create Account →</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.loginText}>
              Already have an account?{' '}
              <Text style={styles.loginLink}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Smart Barber © 2025. Made for India 🇮🇳</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const PRIMARY = '#1a1a2e';
const ACCENT = '#e94560';
const CARD_BG = '#ffffff';
const BORDER = '#e0e0e0';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0f2f5' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  header: { alignItems: 'center', marginBottom: 26 },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  logoIcon: { fontSize: 32 },
  appName: { fontSize: 28, fontWeight: '800', color: PRIMARY, letterSpacing: 1 },
  tagline: { fontSize: 14, color: '#888', marginTop: 4 },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  title: { fontSize: 22, fontWeight: '700', color: PRIMARY, marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#888', marginBottom: 20 },
  errorText: {
    backgroundColor: '#fff0f0',
    color: ACCENT,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
    fontSize: 13,
  },
  roleRow: { flexDirection: 'row', marginBottom: 20, gap: 8 },
  roleBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  roleBtnActive: { borderColor: ACCENT, backgroundColor: '#fff0f3' },
  roleBtnText: { fontSize: 12, color: '#888', fontWeight: '600' },
  roleBtnTextActive: { color: ACCENT },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: '#fafafa',
  },
  inputIcon: { fontSize: 16, marginRight: 10 },
  input: { flex: 1, height: 48, fontSize: 15, color: '#222' },
  eyeIcon: { fontSize: 18, padding: 4 },
  registerBtn: {
    backgroundColor: ACCENT,
    borderRadius: 12,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  btnDisabled: { opacity: 0.7 },
  registerBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  loginText: { textAlign: 'center', color: '#888', fontSize: 14 },
  loginLink: { color: ACCENT, fontWeight: '700' },
  footer: { textAlign: 'center', color: '#bbb', fontSize: 12, marginTop: 30 },
});
