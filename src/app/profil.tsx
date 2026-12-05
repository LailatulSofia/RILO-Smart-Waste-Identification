
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';

type ProfileData = {
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
};

const PROFILE_KEY = '@rilo_profile';

const defaultProfile: ProfileData = {
  name: 'Sofia123',
  email: '',
  phone: '',
  joinedAt: 'November 2026',
};

export default function ProfilScreen() {
  const [profile, setProfile] = useState<ProfileData>(defaultProfile);

  const loadProfile = useCallback(async () => {
    try {
      const savedProfile = await AsyncStorage.getItem(PROFILE_KEY);

      if (savedProfile) {
        const parsedProfile = JSON.parse(savedProfile);

        setProfile({
          ...defaultProfile,
          ...parsedProfile,
          name:
            parsedProfile.name === 'Pengguna RILO'
              ? 'sofia123'
              : parsedProfile.name || 'sofia123',
        });
      } else {
        setProfile(defaultProfile);
      }
    } catch {
      Alert.alert('Terjadi Kesalahan', 'Data profil gagal dimuat.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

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
      <View style={styles.infoIcon}>
        <Feather name={icon} size={19} color="#236B4A" />
      </View>

      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>
          {value || 'Belum ditambahkan'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Halaman */}
        <View style={styles.pageHeader}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Feather name="arrow-left" size={21} color="#174F3B" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.pageTitle}>Profil Saya</Text>
            <Text style={styles.pageSubtitle}>
              Informasi akun pengguna RILO
            </Text>
          </View>
        </View>

        {/* Kartu Profil */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Feather name="user" size={38} color="#236B4A" />
          </View>

          <Text style={styles.profileName}>{profile.name}</Text>
          <Text style={styles.profileEmail}>
            {profile.email || 'Email belum ditambahkan'}
          </Text>

          <View style={styles.memberBadge}>
            <Feather name="feather" size={13} color="#236B4A" />
            <Text style={styles.memberText}>Pengguna RILO</Text>
          </View>

          <View style={styles.joinedContainer}>
            <Feather name="calendar" size={14} color="#708077" />
            <Text style={styles.joinedText}>
              Bergabung sejak {profile.joinedAt}
            </Text>
          </View>

          <Pressable
            style={styles.editButton}
            onPress={() => router.push('/edit-profil')}
          >
            <Feather name="edit-2" size={16} color="#FFFFFF" />
            <Text style={styles.editButtonText}>Edit Profil</Text>
          </Pressable>
        </View>

        {/* Informasi Akun */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informasi Akun</Text>
          <Text style={styles.sectionDescription}>
            Detail informasi yang terhubung dengan profil kamu.
          </Text>

          <View style={styles.infoCard}>
            <InfoItem
              icon="user"
              label="Nama Pengguna"
              value={profile.name}
            />

            <View style={styles.separator} />

            <InfoItem
              icon="mail"
              label="Alamat Email"
              value={profile.email}
            />

            <View style={styles.separator} />

            <InfoItem
              icon="phone"
              label="Nomor Telepon"
              value={profile.phone}
            />
          </View>
        </View>

        {/* Informasi Aplikasi */}
        <Text style={styles.footer}>
          RILO • Smart Waste Identification
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8F5',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 35,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2EAE4',
  },
  headerText: {
    marginLeft: 13,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#174F3B',
  },
  pageSubtitle: {
    fontSize: 12,
    color: '#708077',
    marginTop: 3,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 23,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2EAE4',
    marginBottom: 27,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#E9F3EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  profileName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#174F3B',
    textAlign: 'center',
  },
  profileEmail: {
    fontSize: 13,
    color: '#708077',
    marginTop: 5,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E9F3EC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 13,
    gap: 6,
  },
  memberText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#236B4A',
  },
  joinedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    gap: 6,
  },
  joinedText: {
    fontSize: 12,
    color: '#708077',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#236B4A',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 12,
    marginTop: 20,
    gap: 9,
    width: '100%',
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  section: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#174F3B',
  },
  sectionDescription: {
    fontSize: 12,
    color: '#708077',
    marginTop: 5,
    marginBottom: 13,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2EAE4',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E9F3EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    marginLeft: 13,
  },
  infoLabel: {
    fontSize: 11,
    color: '#708077',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#263B30',
  },
  separator: {
    height: 1,
    backgroundColor: '#EDF1ED',
  },
  aboutCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E9F3EC',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
  },
  aboutIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutText: {
    flex: 1,
    marginLeft: 12,
  },
  aboutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#174F3B',
    marginBottom: 5,
  },
  aboutDescription: {
    fontSize: 11,
    lineHeight: 18,
    color: '#52675B',
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: '#91A097',
  },
});