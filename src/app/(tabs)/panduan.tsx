
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import RiloHeader from '@/components/rilo-header';
import { lightColors } from '@/constants/theme';
import { useAppSettings } from '@/contexts/app-settings-context';

const MAX_CONTENT_WIDTH = 1440;

export default function PanduanScreen() {
  const { t, themeMode, colors } = useAppSettings();
  const { width } = useWindowDimensions();

  // Default aplikasi dan tema terang menggunakan tampilan terang.
  const pageColors = themeMode === 'dark' ? colors : lightColors;
  const isDark = themeMode === 'dark';

  // Padding mengikuti halaman Pengaturan.
  const horizontalPadding = width < 360 ? 17 : 22;
  const cardGap = 14;

  // Responsif: HP 2 kolom, tablet 3 kolom, laptop 4 kolom.
  const columns =
    width >= 1100 ? 4 :
    width >= 700 ? 3 : 2;

  // Lebar aktual area konten setelah dibatasi.
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const sectionWidth = contentWidth - horizontalPadding * 2;

  const cardWidth =
    (sectionWidth - cardGap * (columns - 1)) / columns;

  const styles = createStyles(
    pageColors,
    horizontalPadding,
    cardWidth,
    cardGap,
  );

  const categories = [
    {
      id: 'organik',
      number: '01',
      name: t('guideOrganic'),
      description: t('guideOrganicDescription'),
      image: require('../../../assets/images/organik.png'),
      color: isDark ? '#263F32' : '#DFF1E5',
      imageBg: isDark ? '#345542' : '#C8E5D2',
      accent: '#39815B',
      tags: [
        t('guideOrganicTag1'),
        t('guideOrganicTag2'),
        t('guideOrganicTag3'),
      ],
      guide: t('guideOrganicAction'),
    },
    {
      id: 'daur-ulang',
      number: '02',
      name: t('guideRecycle'),
      description: t('guideRecycleDescription'),
      image: require('../../../assets/images/daur-ulang.png'),
      color: isDark ? '#253D40' : '#DDF0F2',
      imageBg: isDark ? '#34565A' : '#B9E0E5',
      accent: '#398B98',
      tags: [
        t('guideRecycleTag1'),
        t('guideRecycleTag2'),
        t('guideRecycleTag3'),
      ],
      guide: t('guideRecycleAction'),
    },
    {
      id: 'residu',
      number: '03',
      name: t('guideResidue'),
      description: t('guideResidueDescription'),
      image: require('../../../assets/images/residu.png'),
      color: isDark ? '#393A34' : '#EAE9E3',
      imageBg: isDark ? '#505148' : '#DCDCD3',
      accent: '#858675',
      tags: [
        t('guideResidueTag1'),
        t('guideResidueTag2'),
        t('guideResidueTag3'),
      ],
      guide: t('guideResidueAction'),
    },
    {
      id: 'b3-khusus',
      number: '04',
      name: t('guideSpecial'),
      description: t('guideSpecialDescription'),
      image: require('../../../assets/images/b3-khusus.png'),
      color: isDark ? '#45372D' : '#FBE3D0',
      imageBg: isDark ? '#5A4435' : '#F8D4B3',
      accent: '#B96B36',
      tags: [
        t('guideSpecialTag1'),
        t('guideSpecialTag2'),
        t('guideSpecialTag3'),
      ],
      guide: t('guideSpecialAction'),
    },
  ];

  return (
    <View style={styles.container}>
      <RiloHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Heading */}
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>
            {t('guideEyebrow')}
          </Text>

          <Text style={styles.title}>
            {t('guideTitle')}
          </Text>

          <Text style={styles.description}>
            {t('guideSubtitle')}
          </Text>
        </View>

        {/* Principle */}
        <View style={styles.principle}>
          <View style={styles.principleIcon}>
            <Feather
              name="check-circle"
              size={19}
              color={pageColors.accent}
            />
          </View>

          <View style={styles.principleContent}>
            <Text style={styles.principleTitle}>
              {t('guidePrincipleTitle')}
            </Text>

            <Text style={styles.principleText}>
              {t('guidePrincipleText')}
            </Text>
          </View>
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {t('guideCategories')}
            </Text>

            <Text style={styles.sectionCaption}>
              {t('guideCategoryCount')}
            </Text>
          </View>

          <View style={styles.grid}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: category.color,
                    borderColor: pageColors.border,
                  },
                ]}
                activeOpacity={0.85}
                onPress={() =>
                  router.push({
                    pathname: '/kategori/[id]',
                    params: { id: category.id },
                  })
                }
              >
                {/* Image */}
                <View
                  style={[
                    styles.imageContainer,
                    { backgroundColor: category.imageBg },
                  ]}
                >
                  <Image
                    source={category.image}
                    style={styles.categoryImage}
                    resizeMode="cover"
                  />

                  <View style={styles.numberBadge}>
                    <Text
                      style={[
                        styles.numberText,
                        { color: category.accent },
                      ]}
                    >
                      {category.number}
                    </Text>
                  </View>
                </View>

                {/* Card content */}
                <View style={styles.cardContent}>
                  <Text
                    style={[
                      styles.categoryName,
                      { color: pageColors.text },
                    ]}
                  >
                    {category.name}
                  </Text>

                  <Text
                    style={[
                      styles.categoryDescription,
                      { color: pageColors.secondary },
                    ]}
                  >
                    {category.description}
                  </Text>

                  <View
                    style={[
                      styles.divider,
                      { backgroundColor: category.accent + '65' },
                    ]}
                  />

                  {/* Tags */}
                  <View style={styles.tags}>
                    {category.tags.map((tag, index) => (
                      <View
                        key={index}
                        style={[
                          styles.tag,
                          {
                            backgroundColor: isDark
                              ? category.accent + '45'
                              : category.accent + '25',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tagText,
                            {
                              color: isDark
                                ? '#FFFFFF'
                                : category.accent,
                            },
                          ]}
                        >
                          {tag}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <Text
                    style={[
                      styles.guideText,
                      { color: pageColors.secondary },
                    ]}
                  >
                    {category.guide}
                  </Text>

                  {/* Detail navigation */}
                  <View style={styles.cardAction}>
                    <Text
                      style={[
                        styles.detailText,
                        { color: pageColors.accent },
                      ]}
                    >
                      {t('guideSeeDetails')}
                    </Text>

                    <Feather
                      name="arrow-up-right"
                      size={13}
                      color={pageColors.accent}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Feather
            name="info"
            size={14}
            color={pageColors.secondary}
          />

          <Text style={styles.footerText}>
            {t('guideFooter')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(
  colors: typeof lightColors,
  horizontalPadding: number,
  cardWidth: number,
  cardGap: number,
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    // Area konten mengikuti lebar layar.
    content: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      paddingTop: 25,
      paddingBottom: 35,
      gap: 25,
    },

    // Heading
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

    // Principle
    principle: {
      marginHorizontal: horizontalPadding,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 17,
      backgroundColor: colors.surfaceSecondary,
    },

    principleIcon: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },

    principleContent: {
      flex: 1,
      gap: 4,
    },

    principleTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },

    principleText: {
      fontSize: 12,
      lineHeight: 18,
      color: colors.secondary,
    },

    // Category section
    section: {
      marginHorizontal: horizontalPadding,
      gap: 11,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },

    sectionCaption: {
      fontSize: 12,
      color: colors.secondary,
    },

    // Responsive grid
    grid: {
      width: '100%',
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'stretch',
      columnGap: cardGap,
      rowGap: 14,
    },

    card: {
      width: cardWidth,
      borderRadius: 17,
      overflow: 'hidden',
      borderWidth: 1.5,
    },

    imageContainer: {
      width: '100%',
      height: 112,
      overflow: 'hidden',
      position: 'relative',
    },

    categoryImage: {
      width: '100%',
      height: '100%',
    },

    numberBadge: {
      position: 'absolute',
      top: 9,
      right: 9,
      minWidth: 25,
      height: 25,
      paddingHorizontal: 5,
      borderRadius: 13,
      backgroundColor: 'rgba(255,255,255,0.75)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    numberText: {
      fontSize: 10,
      fontWeight: '800',
    },

    cardContent: {
      padding: 12,
      gap: 5,
    },

    categoryName: {
      fontSize: 14,
      fontWeight: '700',
    },

    categoryDescription: {
      fontSize: 12,
      lineHeight: 18,
      minHeight: 36,
    },

    divider: {
      height: 1,
      marginVertical: 5,
    },

    tags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 5,
    },

    tag: {
      paddingHorizontal: 7,
      paddingVertical: 5,
      borderRadius: 12,
    },

    tagText: {
      fontSize: 10,
      fontWeight: '600',
    },

    guideText: {
      fontSize: 12,
      lineHeight: 18,
      marginTop: 4,
      minHeight: 36,
    },

    cardAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 5,
    },

    detailText: {
      fontSize: 12,
      fontWeight: '700',
    },

    // Footer
    footer: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      paddingHorizontal: horizontalPadding,
      gap: 6,
    },

    footerText: {
      fontSize: 12,
      color: colors.secondary,
      textAlign: 'center',
    },
  });
}