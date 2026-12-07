
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAppSettings } from '@/contexts/app-settings-context';
import { lightColors, darkColors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

const PROFILE_KEY = '@rilo_profile';

type ProfileData = {
  username: string;
  email: string;
  phone: string;
  created_at: string;
};

export default function ProfilScreen() {
  const { themeMode, language, t } = useAppSettings();
  const insets = useSafeAreaInsets();

  const c = themeMode === 'dark' ? darkColors : lightColors;
  const secondaryTextColor =
    themeMode === 'dark' ? '#B7C8BE' : '#708077';

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        Alert.alert(t('errorTitle'), t('loginRequired'));
        setProfile(null);
        return;
      }

      const user = authData.user;

      const { data, error } = await supabase
        .from('profiles')
        .select('username, phone, created_at')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;

      const { data: oldProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();

      const stored = await AsyncStorage.getItem(PROFILE_KEY);
      const legacy = stored ? JSON.parse(stored) : null;

      let username =
        data?.username ||
        user.user_metadata?.username ||
        'Pengguna RILO';

      let phone = data?.phone || '';

      if (
        legacy &&
        (!data || username === 'Pengguna RILO') &&
        legacy.name &&
        legacy.name !== 'Pengguna RILO'
      ) {
        username = legacy.name;
        phone = legacy.phone || phone;

        const { error: migrationError } = await supabase
          .from('profiles')
          .upsert({
            id: user.id,
            username,
            phone,
          });

        if (migrationError) throw migrationError;

        await AsyncStorage.removeItem(PROFILE_KEY);
      } else if (!oldProfile) {
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            username,
            phone,
          });

        if (insertError) throw insertError;
      }

      setProfile({
        username,
        email: user.email || '',
        phone,
        created_at:
          data?.created_at || user.created_at || new Date().toISOString(),
      });
    } catch (error) {
      console.error('Gagal memuat profil:', error);
      Alert.alert(t('errorTitle'), t('profileLoadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const formatDate = (date: string) => {
    const locale = language === 'en' ? 'en-US' : 'id-ID';

    return new Date(date).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const InfoItem = ({
    icon,
    label,
    value,
  }: {
    icon: keyof typeof Feather.glyphMap;
    label: string;
    value: string;
  }) => (
    <View style={styles.infoItem}>
      <View style={[styles.infoIcon, { backgroundColor: c.accentSoft }]}>
        <Feather name={icon} size={18} color={c.accent} />
      </View>

      <View style={styles.infoContent}>
        <Text style={[styles.infoLabel, { color: secondaryTextColor }]}>
          {label}
        </Text>
        <Text style={[styles.infoValue, { color: c.text }]}>
          {value || t('notAdded')}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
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
            <Feather name="arrow-left" size={21} color={c.text} />
          </Pressable>

          <Text style={[styles.headerTitle, { color: c.text }]}>
            {t('profileTitle')}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.intro}>
          <View style={[styles.avatar, { backgroundColor: c.accentSoft }]}>
            <Feather name="user" size={36} color={c.accent} />
          </View>

          <Text style={[styles.profileName, { color: c.text }]}>
            {profile?.username || 'RILO'}
          </Text>

          <Text style={[styles.profileEmail, { color: secondaryTextColor }]}>
            {profile?.email || ''}
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: c.text }]}>
          {t('profileInformation')}
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: c.surface, borderColor: c.border },
          ]}
        >
          {loading ? (
            <ActivityIndicator color={c.accent} style={styles.loader} />
          ) : (
            <>
              <InfoItem
                icon="user"
                label={t('username')}
                value={profile?.username || ''}
              />

              <View style={[styles.separator, { backgroundColor: c.border }]} />

              <InfoItem
                icon="mail"
                label={t('emailAddress')}
                value={profile?.email || ''}
              />

              <View style={[styles.separator, { backgroundColor: c.border }]} />

              <InfoItem
                icon="phone"
                label={t('phoneNumber')}
                value={profile?.phone || ''}
              />

              <View style={[styles.separator, { backgroundColor: c.border }]} />

              <InfoItem
                icon="calendar"
                label={t('memberSince')}
                value={
                  profile?.created_at
                    ? formatDate(profile.created_at)
                    : ''
                }
              />
            </>
          )}
        </View>

        <Pressable
          style={[styles.editButton, { backgroundColor: c.accent }]}
          onPress={() => router.push('/edit-profil')}
        >
          <Feather name="edit-2" size={17} color="#FFFFFF" />
          <Text style={styles.editButtonText}>{t('editProfile')}</Text>
        </Pressable>

        <Text style={[styles.footer, { color: secondaryTextColor }]}>
          RILO • Smart Waste Identification
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 35,
    gap: 16,
    width: '100%',
    maxWidth: 950,
    alignSelf: 'center',
  },
  intro: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 7,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  profileName: {
    fontSize: 21,
    fontWeight: '800',
  },
  profileEmail: {
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 5,
  },
  card: {
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 1.5,
  },
  infoItem: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 12,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
    gap: 5,
  },
  infoLabel: {
    fontSize: 12,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  separator: {
    height: 1,
  },
  loader: {
    paddingVertical: 35,
  },
  editButton: {
    minHeight: 50,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 3,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 8,
  },
});