
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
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
  name: 'sofia123',
  email: '',
  phone: '',
  joinedAt: 'November 2026',
};

export default function EditProfilScreen() {
  const [name, setName] = useState(defaultProfile.name);
  const [email, setEmail] = useState(defaultProfile.email);
  const [phone, setPhone] = useState(defaultProfile.phone);
  const [joinedAt, setJoinedAt] = useState(defaultProfile.joinedAt);
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const savedProfile = await AsyncStorage.getItem(PROFILE_KEY);

      if (savedProfile) {
        const data: ProfileData = {
          ...defaultProfile,
          ...JSON.parse(savedProfile),
        };

        setName(
          data.name === 'Pengguna RILO'
            ? 'sofia123'
            : data.name || 'sofia123'
        );
        setEmail(data.email || '');
        setPhone(data.phone || '');
        setJoinedAt(data.joinedAt || defaultProfile.joinedAt);
      } else {
        setName(defaultProfile.name);
        setEmail('');
        setPhone('');
        setJoinedAt(defaultProfile.joinedAt);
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

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Nama wajib diisi', 'Silakan masukkan nama pengguna.');
      return;
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Email tidak valid', 'Periksa kembali alamat email kamu.');
      return;
    }

    if (phone.trim() && !/^[0-9+\-\s]{8,16}$/.test(phone.trim())) {
      Alert.alert('Nomor HP tidak valid', 'Periksa kembali nomor telepon kamu.');
      return;
    }

    try {
      setSaving(true);

      const updatedProfile: ProfileData = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        joinedAt,
      };

      await AsyncStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(updatedProfile)
      );

      Alert.alert(
        'Berhasil',
        'Informasi profil berhasil diperbarui.',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch {
      Alert.alert(
        'Gagal Menyimpan',
        'Terjadi kesalahan saat menyimpan perubahan profil.'
      );
    } finally {
      setSaving(false);
    }
  };

  const FormField = ({
    label,
    icon,
    value,
    onChangeText,
    placeholder,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
  }: {
    label: string;
    icon: keyof typeof Feather.glyphMap;
    value: string;
    onChangeText: (value: string) => void;
    placeholder: string;
    keyboardType?: 'default' | 'email-address' | 'phone-pad';
    autoCapitalize?: 'none' | 'sentences' | 'words';
  }) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <View style={styles.inputContainer}>
        <Feather name={icon} size={18} color="#708077" />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#A0AAA3"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Feather name="arrow-left" size={21} color="#174F3B" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.pageTitle}>Edit Profil</Text>
            <Text style={styles.pageSubtitle}>
              Perbarui informasi akun kamu
            </Text>
          </View>
        </View>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Feather name="user" size={38} color="#236B4A" />
          </View>
          <Text style={styles.avatarDescription}>
            Informasi profil pengguna RILO
          </Text>
        </View>

        {/* Form */}
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Informasi Pribadi</Text>
          <Text style={styles.sectionDescription}>
            Lengkapi informasi berikut untuk memperbarui profil.
          </Text>

          <FormField
            label="Nama Pengguna"
            icon="user"
            value={name}
            onChangeText={setName}
            placeholder="Masukkan nama pengguna"
          />

          <FormField
            label="Alamat Email"
            icon="mail"
            value={email}
            onChangeText={setEmail}
            placeholder="Masukkan alamat email"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <FormField
            label="Nomor Telepon"
            icon="phone"
            value={phone}
            onChangeText={setPhone}
            placeholder="Masukkan nomor telepon"
            keyboardType="phone-pad"
          />

          <Text style={styles.helperText}>
            Email dan nomor telepon boleh dikosongkan jika belum ingin
            menambahkannya.
          </Text>
        </View>

        {/* Save Button */}
        <Pressable
          style={[
            styles.saveButton,
            saving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          <Feather name="save" size={17} color="#FFFFFF" />
          <Text style={styles.saveButtonText}>
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </Text>
        </Pressable>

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
    marginBottom: 25,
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
  avatarSection: {
    alignItems: 'center',
    marginBottom: 25,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#E9F3EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarDescription: {
    fontSize: 12,
    color: '#708077',
    marginTop: 10,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 19,
    borderWidth: 1,
    borderColor: '#E2EAE4',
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
    marginBottom: 22,
    lineHeight: 18,
  },
  fieldContainer: {
    marginBottom: 19,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#405449',
    marginBottom: 9,
  },
  inputContainer: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAF8',
    borderWidth: 1,
    borderColor: '#E2EAE4',
    borderRadius: 11,
    paddingHorizontal: 13,
    gap: 11,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: '#263B30',
    paddingVertical: 11,
  },
  helperText: {
    fontSize: 11,
    color: '#89958D',
    lineHeight: 17,
    marginTop: -2,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#236B4A',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 22,
    gap: 9,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: '#91A097',
    marginTop: 25,
  },
});