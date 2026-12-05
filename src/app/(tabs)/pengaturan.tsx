
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import RiloHeader from '@/components/rilo-header';
import { lightColors } from '@/constants/theme';
import { useAppSettings, ThemeMode } from '@/contexts/app-settings-context';
import { Language } from '@/constants/translations';

type ActiveModal = 'theme' | 'language' | null;

const MAX_CONTENT_WIDTH = 900;

export default function PengaturanScreen() {
  const {
    themeMode,
    language,
    colors,
    t,
    setThemeMode,
    setLanguage,
  } = useAppSettings();

  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [activeModal, setActiveModal] =
    useState<ActiveModal>(null);

  // Konten tetap terang pada mode default aplikasi.
  // Mode gelap hanya aktif saat dipilih secara eksplisit.
  const pageColors =
    themeMode === 'dark' ? colors : lightColors;

  const themeLabels: Record<ThemeMode, string> = {
    system: t('systemTheme'),
    light: t('lightTheme'),
    dark: t('darkTheme'),
  };

  const languageLabels: Record<Language, string> = {
    id: 'Bahasa Indonesia',
    en: 'English',
  };

  const bottomSpace = Math.max(insets.bottom, 20) + 16;
  const horizontalPadding = width < 360 ? 17 : 22;

  const styles = createStyles(
    pageColors,
    horizontalPadding,
    bottomSpace,
  );

  const renderMenu = (
    icon: keyof typeof Feather.glyphMap,
    title: string,
    subtitle: string,
    onPress: () => void,
  ) => (
    <Pressable
      style={styles.menuItem}
      onPress={onPress}
      android_ripple={{ color: pageColors.accentSoft }}
      accessibilityRole="button"
    >
      <View style={styles.iconBox}>
        <Feather
          name={icon}
          size={19}
          color={pageColors.accent}
        />
      </View>

      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>

      <Feather
        name="chevron-right"
        size={19}
        color={pageColors.secondary}
      />
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <RiloHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>
            {t('customizeExperience')}
          </Text>

          <Text style={styles.title}>
            {t('settings')}
          </Text>

          <Text style={styles.description}>
            {t('settingsDescription')}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {t('appPreferences')}
          </Text>

          <View style={styles.card}>
            {renderMenu(
              'globe',
              t('language'),
              languageLabels[language],
              () => setActiveModal('language'),
            )}

            <View style={styles.separator} />

            {renderMenu(
              'sun',
              t('appearance'),
              themeLabels[themeMode],
              () => setActiveModal('theme'),
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {t('support')}
          </Text>

          <View style={styles.card}>
            {renderMenu(
              'help-circle',
              t('helpFaq'),
              t('helpDescription'),
              () => router.push('/bantuan'),
            )}

            <View style={styles.separator} />

            {renderMenu(
              'info',
              t('aboutRilo'),
              t('aboutDescription'),
              () => router.push('/tentang-rilo'),
            )}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>RILO</Text>

          <Text style={styles.footerSubtitle}>
            {t('appVersion')}
          </Text>

          <Text style={styles.footerCaption}>
            {t('appSlogan')}
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={activeModal !== null}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setActiveModal(null)}
          />

          <View
            style={[
              styles.modalContent,
              {
                maxHeight: height * 0.82,
                paddingBottom: bottomSpace,
              },
            ]}
          >
            <View style={styles.modalHandle} />

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              {activeModal === 'language' && (
                <>
                  <Text style={styles.modalTitle}>
                    {t('language')}
                  </Text>

                  <Text style={styles.modalDescription}>
                    {t('chooseLanguage')}
                  </Text>

                  {(
                    [
                      ['id', 'Bahasa Indonesia'],
                      ['en', 'English'],
                    ] as const
                  ).map(([value, title]) => (
                    <Pressable
                      key={value}
                      style={styles.optionItem}
                      onPress={() => {
                        void setLanguage(value);
                        setActiveModal(null);
                      }}
                    >
                      <Text style={styles.optionTitle}>
                        {title}
                      </Text>

                      <Feather
                        name={
                          language === value
                            ? 'check-circle'
                            : 'circle'
                        }
                        size={20}
                        color={pageColors.accent}
                      />
                    </Pressable>
                  ))}
                </>
              )}

              {activeModal === 'theme' && (
                <>
                  <Text style={styles.modalTitle}>
                    {t('appearance')}
                  </Text>

                  <Text style={styles.modalDescription}>
                    {t('chooseTheme')}
                  </Text>

                  {(
                    [
                      [
                        'system',
                        t('systemTheme'),
                        t('systemThemeDescription'),
                      ],
                      [
                        'light',
                        t('lightTheme'),
                        t('lightThemeDescription'),
                      ],
                      [
                        'dark',
                        t('darkTheme'),
                        t('darkThemeDescription'),
                      ],
                    ] as const
                  ).map(([value, title, subtitle]) => (
                    <Pressable
                      key={value}
                      style={styles.optionItem}
                      onPress={() => {
                        void setThemeMode(value);
                        setActiveModal(null);
                      }}
                    >
                      <View style={styles.optionText}>
                        <Text style={styles.optionTitle}>
                          {title}
                        </Text>

                        <Text style={styles.optionSubtitle}>
                          {subtitle}
                        </Text>
                      </View>

                      <Feather
                        name={
                          themeMode === value
                            ? 'check-circle'
                            : 'circle'
                        }
                        size={20}
                        color={pageColors.accent}
                      />
                    </Pressable>
                  ))}
                </>
              )}

              <Pressable
                style={styles.closeButton}
                onPress={() => setActiveModal(null)}
              >
                <Text style={styles.closeButtonText}>
                  {t('close')}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(
  colors: typeof lightColors,
  horizontalPadding: number,
  bottomSpace: number,
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    // Konten dipusatkan di laptop, tetapi tetap penuh di HP.
    content: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      paddingTop: 25,
      paddingBottom: 35,
      gap: 25,
    },

    heading: {
      paddingHorizontal: horizontalPadding,
      gap: 8,
    },

    eyebrow: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.2,
      color: colors.accent,
    },

    title: {
      fontSize: 28,
      fontWeight: '800',
      color: colors.text,
    },

    description: {
      fontSize: 14,
      lineHeight: 21,
      color: colors.secondary,
    },

    section: {
      marginHorizontal: horizontalPadding,
      gap: 11,
    },

    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },

    card: {
      paddingHorizontal: 14,
      paddingVertical: 3,
      backgroundColor: colors.surface,
      borderRadius: 17,
      borderWidth: 1.5,
      borderColor: colors.border,
      overflow: 'hidden',
    },

    menuItem: {
      minHeight: 68,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },

    iconBox: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    menuText: {
      flex: 1,
      gap: 4,
    },

    menuTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },

    menuSubtitle: {
      fontSize: 12,
      color: colors.secondary,
    },

    separator: {
      height: 1,
      backgroundColor: colors.border,
    },

    footer: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 8,
      gap: 5,
    },

    footerTitle: {
      fontSize: 14,
      fontWeight: '800',
      letterSpacing: 1.5,
      color: colors.accent,
    },

    footerSubtitle: {
      fontSize: 12,
      color: colors.secondary,
    },

    footerCaption: {
      fontSize: 12,
      color: colors.secondary,
    },

    modalOverlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.overlay,
    },

    modalBackdrop: {
      ...StyleSheet.absoluteFill,
    },

    modalContent: {
      backgroundColor: colors.surface,
      paddingHorizontal: 24,
      paddingTop: 13,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 14,
    },

    modalScrollContent: {
      gap: 14,
      paddingBottom: 4,
    },

    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: 5,
      backgroundColor: colors.muted,
      alignSelf: 'center',
      marginBottom: 5,
    },

    modalTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
    },

    modalDescription: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.secondary,
      marginBottom: 5,
    },

    optionItem: {
      minHeight: 60,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 12,
      paddingVertical: 8,
    },

    optionText: {
      flex: 1,
      gap: 4,
    },

    optionTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },

    optionSubtitle: {
      fontSize: 12,
      lineHeight: 18,
      color: colors.secondary,
    },

    closeButton: {
      minHeight: 48,
      backgroundColor: colors.accent,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 7,
    },

    closeButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
  });
}
