
import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';

import { supabase } from '@/lib/supabase';

export default function TestSupabaseScreen() {
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState('');
  const [message, setMessage] = useState('');

  // =====================================
  // 1. PENGUJIAN KONEKSI DAN AUTENTIKASI
  // =====================================
  const testConnection = async () => {
    setLoading(true);
    setMessage('');
    setUserId('');

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      let user = sessionData.session?.user ?? null;

      if (!user) {
        const { data, error } =
          await supabase.auth.signInAnonymously();

        if (error) throw error;

        user = data.user;
      }

      if (!user) {
        throw new Error('User tidak ditemukan.');
      }

      setUserId(user.id);
      setMessage('Koneksi dan autentikasi anonim berhasil!');
    } catch (error: any) {
      setMessage(error.message || 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // 2. PENGUJIAN DATABASE (INSERT & SELECT)
  // =====================================
  const testDatabase = async () => {
    setLoading(true);
    setMessage('');

    try {
      // Mengambil sesi pengguna
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      let user = sessionData.session?.user ?? null;

      // Jika belum ada sesi, buat pengguna anonim
      if (!user) {
        const { data, error } =
          await supabase.auth.signInAnonymously();

        if (error) throw error;

        user = data.user;
      }

      if (!user) {
        throw new Error('Pengguna belum terautentikasi.');
      }

      setUserId(user.id);

      // Menyimpan data percobaan ke database
      const { data: insertedData, error: insertError } =
        await supabase
          .from('riwayat_identifikasi')
          .insert({
            user_id: user.id,
            object_name: 'Botol plastik (data uji)',
            material_type: 'Plastik PET',
            category: 'Daur Ulang',
            is_uncertain: false,
          })
          .select()
          .single();

      if (insertError) throw insertError;

      // Membaca kembali data yang sudah disimpan
      const { data: readData, error: readError } =
        await supabase
          .from('riwayat_identifikasi')
          .select('*')
          .eq('id', insertedData.id)
          .single();

      if (readError) throw readError;

      setMessage(
        `Database berhasil! Data "${readData.object_name}" berhasil disimpan dan dibaca.`
      );

    } catch (error: any) {
      setMessage(
        `Pengujian database gagal: ${error.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // 3. TAMPILAN HALAMAN
  // =====================================
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        Pengujian Supabase
      </Text>

      <Text style={styles.description}>
        RILO Smart Waste Identification
      </Text>

      <Pressable
        style={styles.button}
        onPress={testConnection}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            Uji Koneksi Supabase
          </Text>
        )}
      </Pressable>

      <Pressable
        style={styles.button}
        onPress={testDatabase}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            Uji Database Supabase
          </Text>
        )}
      </Pressable>

      {message !== '' && (
        <View style={styles.result}>
          <Text style={styles.resultText}>
            {message}
          </Text>

          {userId !== '' && (
            <>
              <Text style={styles.label}>
                User ID:
              </Text>

              <Text selectable style={styles.userId}>
                {userId}
              </Text>
            </>
          )}
        </View>
      )}
    </ScrollView>
  );
}

// =====================================
// 4. STYLING
// =====================================
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F8F5',
    gap: 16,
  },

  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#174F3B',
    textAlign: 'center',
  },

  description: {
    fontSize: 14,
    color: '#708077',
    textAlign: 'center',
    marginTop: -8,
    marginBottom: 16,
  },

  button: {
    backgroundColor: '#174F3B',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  result: {
    marginTop: 8,
    padding: 18,
    backgroundColor: '#E9F3EC',
    borderRadius: 12,
    gap: 10,
  },

  resultText: {
    color: '#174F3B',
    fontWeight: '700',
  },

  label: {
    color: '#52665A',
    fontWeight: '700',
  },

  userId: {
    color: '#174F3B',
    fontSize: 12,
  },
});