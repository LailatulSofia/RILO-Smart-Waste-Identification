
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

  return error?.message || 'Login gagal. Silakan coba kembali.';
}

export default function LoginScreen() {
  const { language } = useAppSettings();
  const isEnglish = language === 'en';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const text = {
    title: isEnglish ? 'Welcome back' : 'Selamat datang kembali',
    subtitle: isEnglish
      ? 'Sign in to continue using RILO.'
      : 'Masuk ke akunmu dan lanjutkan menggunakan RILO.',
    username: 'Username',
    password: isEnglish ? 'Password' : 'Kata sandi',
    usernamePlaceholder: isEnglish ? 'Enter your username' : 'Masukkan username',
    passwordPlaceholder: isEnglish ? 'Enter your password' : 'Masukkan kata sandi',
    submit: isEnglish ? 'Sign In' : 'Masuk',
    loading: isEnglish ? 'Signing in...' : 'Sedang masuk...',
    noAccount: isEnglish
      ? "Don't have an account?"
      : 'Belum memiliki akun?',
    register: isEnglish ? 'Create Account' : 'Daftar sekarang',
    usernameHint: isEnglish
      ? 'Use your registered RILO username.'
      : 'Gunakan username yang sudah terdaftar di RILO.',
  };

  const handleLogin = async () => {
    setMessage('');

    const cleanUsername = username.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername) || !password) {
      setMessage(
        isEnglish
          ? 'Please enter a valid username and password.'
          : 'Masukkan username dan kata sandi dengan benar.',
      );
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('rilo-auth', {
        body: {
          action: 'login',
          username: cleanUsername,
          password,
        },
      });

      if (error) {
        setMessage(await getErrorMessage(error));
        return;
      }

      if (!data?.success) {
        setMessage(
          data?.message ||
            (isEnglish ? 'Sign in failed.' : 'Login gagal.'),
        );
        return;
      }

      if (!data.session?.access_token || !data.session?.refresh_token) {
        setMessage(
          isEnglish
            ? 'Login succeeded, but the session could not be retrieved.'
            : 'Login berhasil, tetapi sesi akun tidak berhasil diterima.',
        );
        return;
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });

      if (sessionError) {
        setMessage(sessionError.message);
        return;
      }

      router.replace('/(tabs)');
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
            <View style={styles.brandRow}>
              <View style={styles.logoIcon}>
                <Feather name="feather" size={25} color="#FFFFFF" />
              </View>
              <Text style={styles.brandName}>RILO</Text>
            </View>

            <Text style={styles.title}>{text.title}</Text>
            <Text style={styles.subtitle}>{text.subtitle}</Text>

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
                    placeholder={text.usernamePlaceholder}
                    placeholderTextColor="#A2AAA5"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                    returnKeyType="next"
                  />
                </View>

                <Text style={styles.hint}>{text.usernameHint}</Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{text.password}</Text>

                <View style={styles.inputWrapper}>
                  <Feather name="lock" size={17} color={MUTED} />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder={text.passwordPlaceholder}
                    placeholderTextColor="#A2AAA5"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    editable={!loading}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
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
              </View>

              {message ? (
                <View style={styles.messageBox}>
                  <Feather
                    name="alert-circle"
                    size={16}
                    color="#B54747"
                  />
                  <Text style={styles.messageText}>{message}</Text>
                </View>
              ) : null}

              <Pressable
                style={[
                  styles.button,
                  loading && styles.disabledButton,
                ]}
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>{text.submit}</Text>
                )}
              </Pressable>
            </View>

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>{text.noAccount}</Text>

              <Pressable
                onPress={() => router.push('/register' as any)}
                disabled={loading}
                hitSlop={8}
              >
                <Text style={styles.registerLink}>{text.register}</Text>
              </Pressable>
            </View>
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
    paddingVertical: 24,
  },
  container: {
    width: '100%',
    maxWidth: 410,
    alignSelf: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 24,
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
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: DARK,
  },
  subtitle: {
    marginTop: 7,
    marginBottom: 28,
    fontSize: 12,
    lineHeight: 19,
    color: MUTED,
  },
  form: {
    gap: 18,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK,
  },
  inputWrapper: {
    height: 49,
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
    lineHeight: 15,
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
    height: 50,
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
  registerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 25,
  },
  registerText: {
    fontSize: 11,
    color: MUTED,
  },
  registerLink: {
    fontSize: 11,
    fontWeight: '800',
    color: GREEN,
  },
});