
import { useState } from 'react';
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

const questions = [
  {
    question: 'Apa itu aplikasi RILO?',
    answer:
      'RILO (Smart Waste Identification) adalah aplikasi yang membantu pengguna mengenali jenis sampah dan memahami cara pemilahan yang tepat.',
  },
  {
    question: 'Bagaimana cara mengidentifikasi sampah?',
    answer:
      'Buka menu Identifikasi, kemudian ambil foto atau pilih gambar sampah dari perangkat untuk memulai proses identifikasi.',
  },
  {
    question: 'Apa saja kategori sampah di RILO?',
    answer:
      'RILO mengenalkan empat kategori, yaitu Organik, Daur Ulang, Residu, serta B3 dan Khusus.',
  },
];

export default function BantuanScreen() {
  const [expanded, setExpanded] = useState<number | null>(null);
  const { themeMode } = useAppSettings();
  const insets = useSafeAreaInsets();

  const c = themeMode === 'dark' ? darkColors : lightColors;

  const secondaryTextColor =
    themeMode === 'dark' ? '#B7C8BE' : '#708077';

  const accentColor =
    themeMode === 'dark' ? '#8BC9A8' : '#236B4A';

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
            Bantuan & FAQ
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.title, { color: c.text }]}>
          Ada yang ingin kamu ketahui?
        </Text>

        <Text style={[styles.description, { color: secondaryTextColor }]}>
          Temukan jawaban atas pertanyaan seputar penggunaan aplikasi RILO.
        </Text>

        <Text style={[styles.sectionTitle, { color: c.text }]}>
          Pertanyaan umum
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
          {questions.map((item, index) => (
            <View key={index}>
              {index > 0 && (
                <View
                  style={[
                    styles.separator,
                    { backgroundColor: c.border },
                  ]}
                />
              )}

              <Pressable
                style={styles.question}
                onPress={() =>
                  setExpanded(expanded === index ? null : index)
                }
              >
                <Text style={[styles.questionText, { color: c.text }]}>
                  {item.question}
                </Text>

                <Feather
                  name={expanded === index ? 'chevron-up' : 'chevron-down'}
                  size={19}
                  color={secondaryTextColor}
                />
              </Pressable>

              {expanded === index && (
                <Text style={[styles.answer, { color: secondaryTextColor }]}>
                  {item.answer}
                </Text>
              )}
            </View>
          ))}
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
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 35,
    gap: 13,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 30,
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  card: {
    borderRadius: 16,
    paddingHorizontal: 15,
    borderWidth: 1.5,
  },
  question: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
  },
  questionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 20,
  },
  answer: {
    fontSize: 12,
    lineHeight: 20,
    paddingBottom: 16,
    paddingRight: 20,
  },
  separator: {
    height: 1,
  },
});