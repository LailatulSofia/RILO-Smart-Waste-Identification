
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppSettings } from '@/contexts/app-settings-context';
import { lightColors, darkColors } from '@/constants/theme';
import { TranslationKey } from '@/constants/translations';

const MAX_CONTENT_WIDTH = 1180;

const categories = {
  organik: {
    color: '#E8F3E8',
    accent: '#39734B',
    image: require('../../../assets/images/organik.png'),
  },
  'daur-ulang': {
    color: '#E5EFF8',
    accent: '#3975A8',
    image: require('../../../assets/images/daur-ulang.png'),
  },
  residu: {
    color: '#F2ECE5',
    accent: '#9B7047',
    image: require('../../../assets/images/residu.png'),
  },
  'b3-khusus': {
    color: '#F8E8E7',
    accent: '#B44E48',
    image: require('../../../assets/images/b3-khusus.png'),
  },
};

type CategoryId = keyof typeof categories;

const categoryTranslations = {
  organik: {
    name: 'categoryOrganicName',
    description: 'categoryOrganicDescription',
    examples: 'categoryOrganicExamples',
    steps: 'categoryOrganicSteps',
    note: 'categoryOrganicNote',
  },
  'daur-ulang': {
    name: 'categoryRecycleName',
    description: 'categoryRecycleDescription',
    examples: 'categoryRecycleExamples',
    steps: 'categoryRecycleSteps',
    note: 'categoryRecycleNote',
  },
  residu: {
    name: 'categoryResidualName',
    description: 'categoryResidualDescription',
    examples: 'categoryResidualExamples',
    steps: 'categoryResidualSteps',
    note: 'categoryResidualNote',
  },
  'b3-khusus': {
    name: 'categoryHazardousName',
    description: 'categoryHazardousDescription',
    examples: 'categoryHazardousExamples',
    steps: 'categoryHazardousSteps',
    note: 'categoryHazardousNote',
  },
} satisfies Record<
  CategoryId,
  {
    name: TranslationKey;
    description: TranslationKey;
    examples: TranslationKey;
    steps: TranslationKey;
    note: TranslationKey;
  }
>;

export default function DetailKategoriScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { themeMode, t } = useAppSettings();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isDark = themeMode === 'dark';
  const c = isDark ? darkColors : lightColors;

  const category = categories[id as CategoryId];

  const isDesktop = width >= 900;
  const horizontalPadding = width < 360 ? 17 : 22;

  const styles = createStyles(
    c,
    horizontalPadding,
    isDesktop,
    width,
  );

  if (!category) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: c.background }]}>
        <Text style={[styles.errorTitle, { color: c.text }]}>
          Kategori tidak ditemukan
        </Text>

        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backText, { color: c.accent }]}>
            Kembali ke Panduan
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Mengambil seluruh konten sesuai bahasa aktif
  const translation = categoryTranslations[id as CategoryId];

  const categoryName = t(translation.name);
  const categoryDescription = t(translation.description);
  const categoryExamples = t(translation.examples).split('|');
  const categorySteps = t(translation.steps).split('|');
  const categoryNote = t(translation.note);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      {/* Header */}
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
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            hitSlop={10}
          >
            <Feather name="arrow-left" size={21} color={c.text} />
          </TouchableOpacity>

          <Text style={[styles.headerTitle, { color: c.text }]}>
            {t('categoryDetailTitle')}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.mainContent}>
          {/* KIRI: Gambar dan informasi kategori */}
          <View
            style={[
              styles.hero,
              {
                backgroundColor: isDark ? c.surface : category.color,
                borderColor: c.border,
              },
            ]}
          >
            <View style={styles.heroImageContainer}>
              <Image
                source={category.image}
                style={styles.heroImage}
                resizeMode="cover"
              />
            </View>

            <View style={styles.heroContent}>
              <Text
                style={[
                  styles.categoryName,
                  { color: category.accent },
                ]}
              >
                {categoryName}
              </Text>

              <Text style={[styles.description, { color: c.secondary }]}>
                {categoryDescription}
              </Text>

              {/* Contoh sampah */}
              <View style={styles.examplesSection}>
                <Text style={[styles.subsectionTitle, { color: c.text }]}>
                  {t('categoryExamples')}
                </Text>

                <View style={styles.chipContainer}>
                  {categoryExamples.map((example, index) => (
                    <View
                      key={index}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isDark
                            ? category.accent + '25'
                            : '#FFFFFF',
                          borderColor: category.accent + '55',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: isDark ? c.text : category.accent },
                        ]}
                      >
                        {example.trim()}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {/* KANAN: Cara memilah dan catatan */}
          <View style={styles.guideContent}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>
              {t('categoryHowToSort')}
            </Text>

            <View style={styles.stepsList}>
              {categorySteps.map((step, index) => (
                <View style={styles.stepItem} key={index}>
                  <View
                    style={[
                      styles.stepNumber,
                      { backgroundColor: category.color },
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepNumberText,
                        { color: category.accent },
                      ]}
                    >
                      {index + 1}
                    </Text>
                  </View>

                  <Text style={[styles.stepText, { color: c.secondary }]}>
                    {step.trim()}
                  </Text>
                </View>
              ))}
            </View>

            {/* Catatan penting */}
            <View
              style={[
                styles.noteSection,
                {
                  backgroundColor: isDark
                    ? c.surfaceSecondary
                    : category.color,
                  borderColor: category.accent + '35',
                },
              ]}
            >
              <Feather
                name="info"
                size={19}
                color={category.accent}
              />

              <View style={styles.noteContent}>
                <Text
                  style={[
                    styles.noteTitle,
                    { color: isDark ? c.text : category.accent },
                  ]}
                >
                  {t('categoryImportantNote')}
                </Text>

                <Text style={[styles.noteText, { color: c.secondary }]}>
                  {categoryNote}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={[styles.footerText, { color: c.secondary }]}>
          {t('categoryGeneralFooter')}
        </Text>
      </ScrollView>
    </View>
  );
}

function createStyles(
  colors: typeof lightColors,
  horizontalPadding: number,
  isDesktop: boolean,
  screenWidth: number,
) {
  const contentWidth = Math.min(
    screenWidth - horizontalPadding * 2,
    MAX_CONTENT_WIDTH,
  );

  return StyleSheet.create({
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
      alignItems: 'flex-start',
    },

    headerTitle: {
      fontSize: 16,
      fontWeight: '700',
    },

    scrollContent: {
      flexGrow: 1,
      alignItems: 'center',
      paddingTop: isDesktop ? 28 : 20,
      paddingBottom: 35,
      paddingHorizontal: horizontalPadding,
    },

    mainContent: {
      width: '100%',
      maxWidth: contentWidth,
      flexDirection: isDesktop ? 'row' : 'column',
      alignItems: 'stretch',
      gap: isDesktop ? 34 : 22,
    },

    hero: {
      flex: isDesktop ? 1 : undefined,
      width: isDesktop ? undefined : '100%',
      borderRadius: 17,
      overflow: 'hidden',
      borderWidth: 1,
    },

    heroImageContainer: {
      width: '100%',
      height: isDesktop ? 330 : 220,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    },

    heroImage: {
      width: '100%',
      height: '100%',
    },

    heroContent: {
      padding: isDesktop ? 23 : 19,
      paddingTop: 19,
      gap: 10,
    },

    categoryName: {
      fontSize: 25,
      fontWeight: '800',
    },

    description: {
      fontSize: 14,
      lineHeight: 22,
    },

    examplesSection: {
      marginTop: 9,
      gap: 11,
    },

    subsectionTitle: {
      fontSize: 15,
      fontWeight: '700',
    },

    chipContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },

    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 30,
      borderWidth: 1,
    },

    chipText: {
      fontSize: 12,
      fontWeight: '600',
    },

    guideContent: {
      flex: isDesktop ? 1 : undefined,
      width: isDesktop ? undefined : '100%',
      paddingTop: isDesktop ? 10 : 0,
      gap: 21,
    },

    sectionTitle: {
      fontSize: 19,
      fontWeight: '800',
    },

    stepsList: {
      gap: 19,
    },

    stepItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },

    stepNumber: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },

    stepNumberText: {
      fontSize: 13,
      fontWeight: '800',
    },

    stepText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 22,
      paddingTop: 3,
    },

    noteSection: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      padding: 16,
      borderRadius: 13,
      borderWidth: 1,
      gap: 11,
      marginTop: 2,
    },

    noteContent: {
      flex: 1,
      gap: 5,
    },

    noteTitle: {
      fontSize: 14,
      fontWeight: '800',
    },

    noteText: {
      fontSize: 13,
      lineHeight: 20,
    },

    footerText: {
      textAlign: 'center',
      fontSize: 11,
      marginTop: 25,
      paddingBottom: 25,
    },

    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.background,
    },

    errorTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
    },

    backText: {
      fontWeight: '600',
      color: colors.accent,
    },
  });
}