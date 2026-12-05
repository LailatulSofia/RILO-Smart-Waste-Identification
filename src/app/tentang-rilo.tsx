
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppSettings } from '@/contexts/app-settings-context';
import { lightColors, darkColors } from '@/constants/theme';

export default function TentangRiloScreen() {
  const { t, themeMode } = useAppSettings();
  const insets = useSafeAreaInsets();

  const c = themeMode === 'dark' ? darkColors : lightColors;

  const secondaryTextColor =
    themeMode === 'dark' ? '#B7C8BE' : '#708077';

  const accentColor =
    themeMode === 'dark' ? '#8BC9A8' : '#236B4A';
  
    const features = [
    t('aboutFeature1'),
    t('aboutFeature2'),
    t('aboutFeature3'),
    t('aboutFeature4'),
  ];

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      {/* Header mengikuti area status bar perangkat */}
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
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={10}
          >
            <Feather name="arrow-left" size={21} color={c.text} />
          </Pressable>

          <Text style={[styles.headerTitle, { color: c.text }]}>
            {t('aboutRilo')}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.intro}>
          <Text style={[styles.logo, { color: accentColor }]}>RILO</Text>

          <Text style={[styles.subtitle, { color: secondaryTextColor }]}>
            {t('appVersion')}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>
            {t('aboutWhatTitle')}
          </Text>
          <Text style={[styles.description, { color: secondaryTextColor }]}>
            {t('aboutWhatDescription')}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>
            {t('aboutPurposeTitle')}
          </Text>
          <Text style={[styles.description, { color: secondaryTextColor }]}>
            {t('aboutPurposeDescription')}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>
            {t('aboutFeaturesTitle')}
          </Text>

          <View
            style={[
              styles.card,
              {
                backgroundColor: c.surface,
                borderColor: c.border,
              },
            ]}
          >
            {features.map((item, index) => (
              <View style={styles.feature} key={index}>
                <Feather
                  name="check-circle"
                  size={17}
                  color={accentColor}
                />
                <Text style={[styles.featureText, { color: c.text }]}>
                  {item}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    padding: 24,
    paddingBottom: 35,
    gap: 20,
  },
  intro: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 5,
  },
  logo: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  section: {
    gap: 9,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'justify',
  },
  card: {
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderWidth: 1.5,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});