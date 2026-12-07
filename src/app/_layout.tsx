
import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import {
  AppSettingsProvider,
  useAppSettings,
} from '@/contexts/app-settings-context';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { isDark, colors, isReady } = useAppSettings();

  if (!isReady) {
    return null;
  }

  const navigationTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.background,
          card: colors.header,
          text: colors.text,
          border: colors.border,
          primary: colors.accent,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.background,
          card: colors.header,
          text: colors.text,
          border: colors.border,
          primary: colors.accent,
        },
      };

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />

      <AnimatedSplashOverlay />

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />

        <Stack.Screen name="detail/[id]" />
        <Stack.Screen name="hasil-identifikasi" />
        <Stack.Screen name="kategori/[id]" />
        <Stack.Screen name="bantuan" />
        <Stack.Screen name="tentang-rilo" />
        <Stack.Screen name="profil" />
        <Stack.Screen name="edit-profil" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppSettingsProvider>
        <RootNavigator />
      </AppSettingsProvider>
    </SafeAreaProvider>
  );
}