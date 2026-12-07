
import { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Animated,
  Easing,
} from 'react-native';

import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppSettings } from '@/contexts/app-settings-context';
import { lightColors, darkColors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

type PopupType = 'success' | 'error';

export default function EditProfilScreen() {
  const { themeMode, language, t } = useAppSettings();
  const insets = useSafeAreaInsets();

  const c = themeMode === 'dark' ? darkColors : lightColors;
  const isDark = themeMode === 'dark';

  const secondaryTextColor = isDark ? '#B7C8BE' : '#708077';

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [usernameError, setUsernameError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Popup notification
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupType, setPopupType] = useState<PopupType>('success');
  const [popupMessage, setPopupMessage] = useState('');

  const popupScale = useRef(new Animated.Value(0.85)).current;
  const popupOpacity = useRef(new Animated.Value(0)).current;

  // Menampilkan popup
  const showPopup = (type: PopupType, message: string) => {
    setPopupType(type);
    setPopupMessage(message);
    setPopupVisible(true);

    popupScale.setValue(0.85);
    popupOpacity.setValue(0);

    Animated.parallel([
      Animated.spring(popupScale, {
        toValue: 1,
        friction: 7,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(popupOpacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Menutup popup
  const closePopup = () => {
    Animated.parallel([
      Animated.timing(popupScale, {
        toValue: 0.9,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(popupOpacity, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setPopupVisible(false);
    });
  };

  // Mengambil data profil dari Supabase
  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);

      setUsernameError('');
      setPhoneError('');

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        showPopup('error', t('loginRequired'));
        return;
      }

      const user = authData.user;

      setEmail(user.email || '');

      const { data, error } = await supabase
        .from('profiles')
        .select('username, phone')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;

      const initialUsername =
        data?.username ||
        user.user_metadata?.username ||
        'Pengguna RILO';

      const initialPhone = data?.phone || '';

      setUsername(initialUsername);
      setPhone(initialPhone);

      // Membuat profil jika belum tersedia
      if (!data) {
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            username: initialUsername,
            phone: initialPhone,
          });

        if (insertError) throw insertError;
      }
    } catch (error) {
      console.error('Gagal memuat profil:', error);

      showPopup('error', t('profileLoadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  // Perubahan nama pengguna
  const handleUsernameChange = (value: string) => {
    setUsername(value);
    setUsernameError('');
  };

  // Perubahan nomor telepon
  const handlePhoneChange = (value: string) => {
    setPhone(value);
    setPhoneError('');
  };

  // Menyimpan perubahan profil
  const handleSave = async () => {
    setUsernameError('');
    setPhoneError('');

    const cleanName = username.trim();
    const cleanPhone = phone.trim();

    let hasError = false;

    if (!cleanName) {
      setUsernameError(t('usernameRequired'));
      hasError = true;
    }

    if (
      cleanPhone &&
      !/^[0-9+\-\s]{8,16}$/.test(cleanPhone)
    ) {
      setPhoneError(t('phoneInvalid'));
      hasError = true;
    }

    if (hasError) return;

    try {
      setSaving(true);

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        showPopup('error', t('loginRequired'));
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: authData.user.id,
            username: cleanName,
            phone: cleanPhone,
          },
          { onConflict: 'id' }
        );

      if (error) throw error;

      setUsername(cleanName);
      setPhone(cleanPhone);

      showPopup('success', t('profileSaveSuccess'));
    } catch (error) {
      console.error('Gagal menyimpan profil:', error);

      showPopup('error', t('profileSaveError'));
    } finally {
      setSaving(false);
    }
  };

  // Komponen input
  const Field = ({
    label,
    value,
    onChangeText,
    placeholder,
    icon,
    editable = true,
    error,
    helper,
  }: {
    label: string;
    value: string;
    onChangeText?: (value: string) => void;
    placeholder?: string;
    icon: keyof typeof Feather.glyphMap;
    editable?: boolean;
    error?: string;
    helper?: string;
  }) => (
    <View style={styles.fieldContainer}>
      <Text style={[styles.label, { color: c.text }]}>
        {label}
      </Text>

      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: editable ? c.surface : c.background,
            borderColor: error ? '#D94B4B' : c.border,
          },
        ]}
      >
        <Feather
          name={icon}
          size={18}
          color={secondaryTextColor}
        />

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={secondaryTextColor}
          editable={editable && !saving}
          autoCapitalize={icon === 'user' ? 'words' : 'none'}
          keyboardType={
            icon === 'phone' ? 'phone-pad' : 'default'
          }
          style={[
            styles.input,
            { color: c.text },
            !editable && { opacity: 0.65 },
          ]}
        />
      </View>

      {error ? (
        <Text style={styles.fieldError}>
          {error}
        </Text>
      ) : helper ? (
        <Text style={[styles.helperText, { color: secondaryTextColor }]}>
          {helper}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: c.background },
      ]}
    >
      {/* Header mengikuti Bantuan & FAQ */}
      <View
        style={[
          styles.headerSafeArea,
          {
            paddingTop: insets.top,
            backgroundColor: c.surface,
            borderBottomColor: c.border,
          },
        ]}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={10}
          >
            <Feather
              name="arrow-left"
              size={21}
              color={c.text}
            />
          </Pressable>

          <Text style={[styles.headerTitle, { color: c.text }]}>
            {t('editProfileTitle')}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <Text style={[styles.title, { color: c.text }]}>
            {t('personalInformation')}
          </Text>

          <Text
            style={[
              styles.description,
              { color: secondaryTextColor },
            ]}
          >
            {t('personalInformationDescription')}
          </Text>

          {loading ? (
            <ActivityIndicator
              color={c.accent}
              size="large"
              style={styles.loader}
            />
          ) : (
            <>
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: c.surface,
                    borderColor: c.border,
                  },
                ]}
              >
                <Field
                  label={t('username')}
                  value={username}
                  onChangeText={handleUsernameChange}
                  placeholder={t('usernamePlaceholder')}
                  icon="user"
                  error={usernameError}
                />

                <Field
                  label={t('emailAddress')}
                  value={email}
                  icon="mail"
                  editable={false}
                  helper={t('emailManagedByAuth')}
                />

                <Field
                  label={t('phoneNumber')}
                  value={phone}
                  onChangeText={handlePhoneChange}
                  placeholder={t('phonePlaceholder')}
                  icon="phone"
                  error={phoneError}
                  helper={t('optionalContact')}
                />
              </View>

              {/* Tombol simpan */}
              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={[
                  styles.saveButton,
                  {
                    backgroundColor: c.accent,
                    opacity: saving ? 0.7 : 1,
                  },
                ]}
              >
                {saving ? (
                  <>
                    <ActivityIndicator
                      color="#FFFFFF"
                      size="small"
                    />
                    <Text style={styles.saveButtonText}>
                      {t('saving')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Feather
                      name="save"
                      size={17}
                      color="#FFFFFF"
                    />
                    <Text style={styles.saveButtonText}>
                      {t('saveChanges')}
                    </Text>
                  </>
                )}
              </Pressable>

              {/* Tombol kembali */}
              <Pressable
                onPress={() => router.back()}
                disabled={saving}
                style={styles.cancelButton}
              >
                <Text
                  style={[
                    styles.cancelButtonText,
                    { color: c.accent },
                  ]}
                >
                  {language === 'en'
                    ? 'Back to Profile'
                    : 'Kembali ke Profil'}
                </Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CUSTOM POPUP NOTIFICATION */}
      <Modal
        visible={popupVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePopup}
      >
        <View style={styles.popupOverlay}>
          <Animated.View
            style={[
              styles.popupCard,
              {
                backgroundColor: c.surface,
                borderColor: c.border,
                opacity: popupOpacity,
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            {/* Ikon popup */}
            <View
              style={[
                styles.popupIcon,
                {
                  backgroundColor:
                    popupType === 'success'
                      ? isDark
                        ? '#214B35'
                        : '#E2F4E8'
                      : isDark
                        ? '#522B2B'
                        : '#FCE8E8',
                },
              ]}
            >
              <Feather
                name={
                  popupType === 'success'
                    ? 'check-circle'
                    : 'alert-circle'
                }
                size={35}
                color={
                  popupType === 'success'
                    ? '#2E9D60'
                    : '#D94B4B'
                }
              />
            </View>

            {/* Judul popup */}
            <Text
              style={[
                styles.popupTitle,
                { color: c.text },
              ]}
            >
              {popupType === 'success'
                ? language === 'en'
                  ? 'Success!'
                  : 'Berhasil!'
                : language === 'en'
                  ? 'Something went wrong'
                  : 'Terjadi Kesalahan'}
            </Text>

            {/* Pesan popup */}
            <Text
              style={[
                styles.popupMessage,
                { color: secondaryTextColor },
              ]}
            >
              {popupMessage}
            </Text>

            {/* Tombol popup */}
            <Pressable
              onPress={closePopup}
              style={[
                styles.popupButton,
                { backgroundColor: c.accent },
              ]}
            >
              <Text style={styles.popupButtonText}>
                {language === 'en' ? 'Got it' : 'Mengerti'}
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Header
  headerSafeArea: {
    borderBottomWidth: 1,
  },
  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 14,
  },
  backButton: {
    width: 35,
    height: 35,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },

  // Content
  keyboard: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 35,
    gap: 13,
    width: '100%',
    maxWidth: 950,
    alignSelf: 'center',
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 30,
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 7,
  },

  // Form
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    gap: 17,
  },
  fieldContainer: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  inputWrapper: {
    minHeight: 49,
    borderWidth: 1,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    gap: 11,
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 11,
  },
  helperText: {
    fontSize: 11,
    lineHeight: 17,
  },
  fieldError: {
    color: '#D94B4B',
    fontSize: 11,
    lineHeight: 17,
  },
  loader: {
    paddingVertical: 45,
  },

  // Save button
  saveButton: {
    minHeight: 50,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  cancelButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Popup
  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  popupCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    borderWidth: 1,
  },
  popupIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  popupTitle: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 9,
  },
  popupMessage: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  popupButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  popupButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
