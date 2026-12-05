
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  darkColors,
  lightColors,
  systemDarkColors,
  ThemeColors,
} from '@/constants/theme';

import {
  Language,
  TranslationKey,
  translate,
} from '@/constants/translations';

export type ThemeMode = 'system' | 'light' | 'dark';

type AppSettingsContextType = {
  themeMode: ThemeMode;
  language: Language;
  isDark: boolean;
  colors: ThemeColors;
  isReady: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  t: (key: TranslationKey) => string;
};

const STORAGE_KEY = '@rilo_app_settings';

const AppSettingsContext =
  createContext<AppSettingsContextType | undefined>(undefined);

export function AppSettingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const systemTheme = useColorScheme();

  const [themeMode, setThemeModeState] =
    useState<ThemeMode>('system');

  const [language, setLanguageState] =
    useState<Language>('id');

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);

        if (stored) {
          const parsed = JSON.parse(stored);

          if (
            parsed.themeMode === 'system' ||
            parsed.themeMode === 'light' ||
            parsed.themeMode === 'dark'
          ) {
            if (mounted) setThemeModeState(parsed.themeMode);
          }

          if (parsed.language === 'id' || parsed.language === 'en') {
            if (mounted) setLanguageState(parsed.language);
          }
        }
      } catch (error) {
        console.warn('Gagal membaca pengaturan RILO:', error);
      } finally {
        if (mounted) setIsReady(true);
      }
    };

    loadSettings();

    return () => {
      mounted = false;
    };
  }, []);

  const saveSettings = useCallback(
    async (nextTheme: ThemeMode, nextLanguage: Language) => {
      try {
        await AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            themeMode: nextTheme,
            language: nextLanguage,
          }),
        );
      } catch (error) {
        console.warn('Gagal menyimpan pengaturan RILO:', error);
      }
    },
    [],
  );

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      setThemeModeState(mode);
      await saveSettings(mode, language);
    },
    [language, saveSettings],
  );

  const setLanguage = useCallback(
    async (nextLanguage: Language) => {
      setLanguageState(nextLanguage);
      await saveSettings(themeMode, nextLanguage);
    },
    [themeMode, saveSettings],
  );

  const isSystemDark =
    themeMode === 'system' && systemTheme === 'dark';

  const isDark = themeMode === 'dark' || isSystemDark;

  const colors =
    themeMode === 'dark'
      ? darkColors
      : isSystemDark
        ? systemDarkColors
        : lightColors;

  const t = useCallback(
    (key: TranslationKey) => translate(language, key),
    [language],
  );

  const value = useMemo(
    () => ({
      themeMode,
      language,
      isDark,
      colors,
      isReady,
      setThemeMode,
      setLanguage,
      t,
    }),
    [
      themeMode,
      language,
      isDark,
      colors,
      isReady,
      setThemeMode,
      setLanguage,
      t,
    ],
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  const context = useContext(AppSettingsContext);

  if (!context) {
    throw new Error(
      'useAppSettings harus digunakan di dalam AppSettingsProvider.',
    );
  }

  return context;
}