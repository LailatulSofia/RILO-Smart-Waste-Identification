
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppSettings } from '@/contexts/app-settings-context';

export default function RiloHeader() {
  const { colors, isDark } = useAppSettings();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const horizontalPadding = width < 360 ? 16 : 22;

  return (
    <View
      style={[
        styles.header,
        {
          paddingTop: insets.top,
          height: 66 + insets.top,
          paddingHorizontal: horizontalPadding,
          backgroundColor: colors.header,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.brand}>
        <View
          style={[
            styles.brandMark,
            {
              backgroundColor: isDark ? '#D8EEAE' : colors.accentDark,
            },
          ]}
        >
          <Feather
            name="feather"
            size={21}
            color={isDark ? '#174F3B' : '#FFFFFF'}
          />
        </View>

        <View>
          <Text
            style={[
              styles.brandName,
              {
                color: isDark ? '#F0F5F1' : colors.accentDark,
              },
            ]}
          >
            RILO
          </Text>

          <Text
            style={[
              styles.brandDescription,
              {
                color: isDark ? '#A8B9AE' : colors.secondary,
              },
            ]}
          >
            SMART WASTE IDENTIFICATION
          </Text>
        </View>
      </View>

      <Pressable
        style={[
          styles.profileButton,
          {
            backgroundColor: colors.accentSoft,
            borderColor: colors.border,
          },
        ]}
        onPress={() => router.push('/profil')}
        accessibilityRole="button"
        accessibilityLabel="Buka profil"
      >
        <Feather
          name="user"
          size={20}
          color={isDark ? '#D8EEAE' : colors.accentDark}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 35,
    height: 35,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 28,
    letterSpacing: -1,
  },
  brandDescription: {
    fontSize: 8,
    letterSpacing: 0.5,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});