
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { supabase } from '@/lib/supabase';

export default function IndexScreen() {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const checkAuthentication = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (!active) return;

        const user = data.session?.user;

        if (user && !user.is_anonymous) {
          router.replace('/(tabs)');
        } else {
          router.replace('/login');
        }
      } catch (error) {
        console.error('Pemeriksaan autentikasi:', error);

        if (active) {
          router.replace('/login');
        }
      } finally {
        if (active) setChecking(false);
      }
    };

    checkAuthentication();

    return () => {
      active = false;
    };
  }, []);

  if (!checking) return null;

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#174F3B" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
});