
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { supabase } from '@/lib/supabase';
import { useAppSettings } from '@/contexts/app-settings-context';

const GREEN = '#174F3B';
const DARK = '#183D2E';
const MUTED = '#78877F';
const BORDER = '#E4E9E5';

async function getErrorMessage(error: any) {
  try {
    if (error?.context?.json) {
      const body = await error.context.json();
      if (body?.message) return body.message;
    }
  } catch {}

  return error?.message || 'Pendaftaran gagal. Silakan coba kembali.';
}

export default function RegisterScreen() {
  const { language } = useAppSettings();
  const isEnglish = language === 'en';

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const text = {
    title: isEnglish ? 'Create your account' : 'Buat akun RILO',
    subtitle: isEnglish
      ? 'Join RILO and manage your waste identification history.'
      : 'Mulai gunakan RILO untuk mengelola identifikasi sampahmu.',
    username: 'Username',
    email: 'Email',
    password: isEnglish ? 'Password' : 'Kata sandi',
    confirm: isEnglish ? 'Confirm password' : 'Konfirmasi kata sandi',
    usernameHint: isEnglish
      ? '3–24 lowercase letters, numbers, or underscores.'
      : '3–24 karakter: huruf kecil, angka, atau underscore.',
    passwordHint: isEnglish
      ? 'At least 8 characters with uppercase, lowercase, number, and symbol.'
      : 'Minimal 8 karakter, huruf besar, kecil, angka, dan simbol.',
    submit: isEnglish ? 'Create Account' : 'Buat Akun',
    loading: isEnglish ? 'Creating account...' : 'Membuat akun...',
    haveAccount: isEnglish
      ? 'Already have an account?'
      : 'Sudah punya akun?',
    login: isEnglish ? 'Sign in' : 'Masuk',
    back: isEnglish ? 'Back' : 'Kembali',
    backLogin: isEnglish ? 'Go to Sign In' : 'Kembali ke Login',
    successTitle: isEnglish
      ? 'Registration successful'
      : 'Pendaftaran berhasil',
    successMessage: isEnglish
      ? 'Check your email and verify your account before signing in.'
      : 'Periksa email dan lakukan verifikasi akun sebelum login.',
  };

  const handleRegister = async () => {
    setMessage('');

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      setMessage(
        isEnglish
          ? 'Username must contain 3–24 lowercase letters, numbers, or underscores.'
          : 'Username harus 3–24 karakter dan hanya boleh menggunakan huruf kecil, angka, serta underscore.',
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setMessage(isEnglish ? 'Invalid email format.' : 'Format email tidak valid.');
      return;
    }

    const validPassword =
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[^A-Za-z0-9]/.test(password);

    if (!validPassword) {
      setMessage(text.passwordHint);
      return;
    }

    if (password !== confirmPassword) {
      setMessage(
        isEnglish
          ? 'Passwords do not match.'
          : 'Konfirmasi kata sandi tidak cocok.',
      );
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('rilo-auth', {
        body: {
          action: 'signup',
          username: cleanUsername,
          email: cleanEmail,
          password,
        },
      });

      if (error) {
        setMessage(await getErrorMessage(error));
        return;
      }

      if (!data?.success) {
        setMessage(data?.message || (isEnglish ? 'Registration failed.' : 'Pendaftaran gagal.'));
        return;
      }

      setSuccess(true);
    } catch (error: any) {
      setMessage(
        error?.message ||
          (isEnglish
            ? 'An unexpected error occurred.'
            : 'Terjadi kesalahan yang tidak terduga.'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <Pressable
              style={styles.backButton}
              onPress={() => router.replace('/login')}
              hitSlop={10}
            >
              <Feather name="arrow-left" size={18} color={GREEN} />
              <Text style={styles.backText}>{text.back}</Text>
            </Pressable>

            <View style={styles.brandRow}>
              <View style={styles.logoIcon}>
                <Feather name="feather" size={25} color="#FFFFFF" />
              </View>
              <Text style={styles.brandName}>RILO</Text>
            </View>

            <Text style={styles.title}>{text.title}</Text>
            <Text style={styles.subtitle}>{text.subtitle}</Text>

            {success ? (
              <View style={styles.successCard}>
                <View style={styles.successIcon}>
                  <Feather name="mail" size={27} color={GREEN} />
                </View>

                <Text style={styles.successTitle}>{text.successTitle}</Text>
                <Text style={styles.successMessage}>{text.successMessage}</Text>

                <Pressable
                  style={styles.button}
                  onPress={() => router.replace('/login')}
                >
                  <Text style={styles.buttonText}>{text.backLogin}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.form}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>{text.username}</Text>
                  <View style={styles.inputWrapper}>
                    <Feather name="user" size={17} color={MUTED} />
                    <TextInput
                      style={styles.input}
                      value={username}
                      onChangeText={(value) =>
                        setUsername(value.toLowerCase().replace(/\s/g, ''))
                      }
                      placeholder="contoh: rilo_user"
                      placeholderTextColor="#A2AAA5"
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!loading}
                    />
                  </View>
                  <Text style={styles.hint}>{text.usernameHint}</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>{text.email}</Text>
                  <View style={styles.inputWrapper}>
                    <Feather name="mail" size={17} color={MUTED} />
                    <TextInput
                      style={styles.input}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="nama@email.com"
                      placeholderTextColor="#A2AAA5"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!loading}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>{text.password}</Text>
                  <View style={styles.inputWrapper}>
                    <Feather name="lock" size={17} color={MUTED} />
                    <TextInput
                      style={styles.input}
                      value={password}
                      onChangeText={setPassword}
                      placeholder="••••••••"
                      placeholderTextColor="#A2AAA5"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      editable={!loading}
                    />
                    <Pressable
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={8}
                    >
                      <Feather
                        name={showPassword ? 'eye-off' : 'eye'}
                        size={18}
                        color={MUTED}
                      />
                    </Pressable>
                  </View>
                  <Text style={styles.hint}>{text.passwordHint}</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>{text.confirm}</Text>
                  <View style={styles.inputWrapper}>
                    <Feather name="shield" size={17} color={MUTED} />
                    <TextInput
                      style={styles.input}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="••••••••"
                      placeholderTextColor="#A2AAA5"
                      secureTextEntry={!showPassword}
                      editable={!loading}
                    />
                  </View>
                </View>

                {message ? (
                  <View style={styles.messageBox}>
                    <Feather name="alert-circle" size={16} color="#B54747" />
                    <Text style={styles.messageText}>{message}</Text>
                  </View>
                ) : null}

                <Pressable
                  style={[styles.button, loading && styles.disabledButton]}
                  onPress={handleRegister}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>{text.submit}</Text>
                  )}
                </Pressable>
              </View>
            )}

            {!success && (
              <View style={styles.loginRow}>
                <Text style={styles.loginText}>{text.haveAccount}</Text>
                <Pressable
                  onPress={() => router.replace('/login')}
                  hitSlop={8}
                >
                  <Text style={styles.loginLink}>{text.login}</Text>
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 23,
    paddingTop: 8,
    paddingBottom: 20,
  },
  container: {
    width: '100%',
    maxWidth: 410,
    alignSelf: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    marginBottom: 18,
    paddingVertical: 5,
  },
  backText: {
    fontSize: 12,
    fontWeight: '600',
    color: GREEN,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 17,
  },
  logoIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 2,
    color: GREEN,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: DARK,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 23,
    fontSize: 12,
    lineHeight: 18,
    color: MUTED,
  },
  form: {
    gap: 14,
  },
  inputGroup: {
    gap: 7,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK,
  },
  inputWrapper: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 12,
    color: DARK,
    outlineStyle: 'none' as any,
  },
  hint: {
    fontSize: 10,
    lineHeight: 14,
    color: MUTED,
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 9,
    backgroundColor: '#FFF4F2',
  },
  messageText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: '#A33B3B',
  },
  button: {
    height: 49,
    borderRadius: 11,
    backgroundColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.65,
  },
  loginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 22,
  },
  loginText: {
    fontSize: 11,
    color: MUTED,
  },
  loginLink: {
    fontSize: 11,
    fontWeight: '800',
    color: GREEN,
  },
  successCard: {
    alignItems: 'center',
    padding: 23,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    gap: 13,
  },
  successIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F1F5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: DARK,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 12,
    lineHeight: 19,
    color: MUTED,
    textAlign: 'center',
  },
});
