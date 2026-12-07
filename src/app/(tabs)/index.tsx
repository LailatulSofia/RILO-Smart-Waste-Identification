
import { Feather } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import RiloHeader from '@/components/rilo-header';
import { darkColors, lightColors } from '@/constants/theme';
import { useAppSettings } from '@/contexts/app-settings-context';
import { supabase } from '@/lib/supabase';

const MAX_CONTENT_WIDTH = 1348;

type RecentItem = {
  id: string;
  object_name: string;
  material_type: string | null;
  category: string | null;
  is_uncertain: boolean;
  image_path: string | null;
  created_at: string;
  imageUrl?: string;
};

export default function HomeScreen() {
  const { themeMode, language } = useAppSettings();
  const { width } = useWindowDimensions();

  const isDark = themeMode === 'dark';
  const c = isDark ? darkColors : lightColors;

  const isDesktop = width >= 1000;
  const horizontalPadding = width < 360 ? 17 : 22;

  const [totalIdentified, setTotalIdentified] = useState(0);
  const [totalFavorites, setTotalFavorites] = useState(0);
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const isEnglish = language === 'en';

  const text = {
    welcome: isEnglish ? 'WELCOME TO RILO' : 'SELAMAT DATANG DI RILO',
    title: isEnglish
      ? 'Know your waste, sort it right.'
      : 'Kenali sampah, pilah dengan tepat.',
    description: isEnglish
      ? 'Turn small habits into a big impact for the environment.'
      : 'Ubah kebiasaan kecil jadi dampak besar untuk lingkungan.',
    identify: isEnglish ? 'Identify your waste' : 'Identifikasi sampahmu',
    identifyDescription: isEnglish
      ? 'Take a photo or choose an image to discover its material and how to sort it.'
      : 'Ambil foto atau pilih gambar sampah untuk mengetahui jenis material dan cara memilahnya.',
    startIdentify: isEnglish ? 'Start Identification' : 'Mulai Identifikasi',
    activity: isEnglish ? 'Your Activity' : 'Aktivitasmu',
    identified: isEnglish ? 'Identified Waste' : 'Sampah Teridentifikasi',
    favorites: isEnglish ? 'Favorites' : 'Favorit',
    recent: isEnglish ? 'Recently Identified' : 'Terakhir Diidentifikasi',
    seeAll: isEnglish ? 'See all' : 'Lihat semua',
    empty: isEnglish
      ? 'No identification history yet.'
      : 'Belum ada riwayat identifikasi.',
    unknown: isEnglish ? 'Unknown object' : 'Objek tidak dikenal',
    uncertain: isEnglish ? 'Could not be identified' : 'Tidak dapat dipastikan',
    today: isEnglish ? 'Today' : 'Hari ini',
    yesterday: isEnglish ? 'Yesterday' : 'Kemarin',
    loading: isEnglish ? 'Loading activity...' : 'Memuat aktivitas...',
  };

  // Mengambil data aktivitas dan riwayat dari Supabase
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadHomeData = async () => {
        try {
          setLoading(true);

          // Menggunakan sesi login yang sudah tersedia.
          // Tidak membuat akun anonim baru secara otomatis.
          const {
            data: sessionData,
            error: sessionError,
          } = await supabase.auth.getSession();

          if (sessionError) throw sessionError;

          const user = sessionData.session?.user ?? null;

          if (!user || user.is_anonymous) {
            if (isActive) router.replace('/login');
            return;
          }

          const [totalResult, favoriteResult, recentResult] =
            await Promise.all([
              supabase
                .from('riwayat_identifikasi')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', user.id),

              supabase
                .from('riwayat_identifikasi')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', user.id)
                .eq('is_favorite', true),

              supabase
                .from('riwayat_identifikasi')
                .select(
                  'id, object_name, material_type, category, is_uncertain, image_path, created_at',
                )
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(3),
            ]);

          if (totalResult.error) throw totalResult.error;
          if (favoriteResult.error) throw favoriteResult.error;
          if (recentResult.error) throw recentResult.error;

          const records = (recentResult.data ?? []) as RecentItem[];

          const recordsWithImages = await Promise.all(
            records.map(async (record) => {
              if (!record.image_path) return record;

              const { data } = await supabase.storage
                .from('foto-sampah')
                .createSignedUrl(record.image_path, 3600);

              return {
                ...record,
                imageUrl: data?.signedUrl,
              };
            }),
          );

          if (!isActive) return;

          setTotalIdentified(totalResult.count ?? 0);
          setTotalFavorites(favoriteResult.count ?? 0);
          setRecentItems(recordsWithImages);
        } catch (error) {
          console.error('Gagal memuat data beranda:', error);
        } finally {
          if (isActive) setLoading(false);
        }
      };

      loadHomeData();

      return () => {
        isActive = false;
      };
    }, []),
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();

    const isToday = date.toDateString() === now.toDateString();

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);

    const isYesterday = date.toDateString() === yesterday.toDateString();

    const dayLabel = isToday
      ? text.today
      : isYesterday
        ? text.yesterday
        : date.toLocaleDateString(isEnglish ? 'en-US' : 'id-ID', {
            day: 'numeric',
            month: 'short',
          });

    const timeLabel = date.toLocaleTimeString(
      isEnglish ? 'en-US' : 'id-ID',
      {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      },
    );

    return `${dayLabel}, ${timeLabel}`;
  };

  const styles = createStyles(c, horizontalPadding, isDesktop);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <RiloHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.pageContent}>
          {/* WELCOME */}
          <View style={styles.welcome}>
            <Text style={styles.eyebrow}>{text.welcome}</Text>

            <Text style={styles.welcomeTitle}>{text.title}</Text>

            <Text style={styles.welcomeDescription}>
              {text.description}
            </Text>
          </View>

          {/* MAIN LAYOUT */}
          <View style={styles.mainLayout}>
            {/* KOLOM KIRI: IDENTIFIKASI */}
            <View style={styles.leftColumn}>
              <View style={styles.identifyCard}>
                <View style={styles.scanPreview}>
                  <Image
                    source={require('../../../assets/images/rilo-scan.png')}
                    style={styles.scanPhoto}
                    resizeMode={isDesktop ? 'contain' : 'cover'}
                  />

                  <View style={styles.technologyBadge}>
                    <Feather name="zap" size={11} color="#174F3B" />
                    <Text style={styles.badgeText}>AI Vision</Text>
                  </View>

                  {!isDesktop && (
                    <>
                      <View style={styles.scanArea} />
                      <View style={styles.scanLine} />
                    </>
                  )}
                </View>

                <View style={styles.identifyDescription}>
                  <Text style={styles.identifyTitle}>
                    {text.identify}
                  </Text>

                  <Text style={styles.identifyText}>
                    {text.identifyDescription}
                  </Text>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.identifyButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={() => router.push('/identifikasi')}
                >
                  <Feather name="camera" size={19} color="#FFFFFF" />
                  <Text style={styles.identifyButtonText}>
                    {text.startIdentify}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* KOLOM KANAN: AKTIVITAS DAN RIWAYAT */}
            <View style={styles.rightColumn}>
              {/* AKTIVITAS */}
              <View style={styles.activitySection}>
                <Text style={styles.sectionTitle}>
                  {text.activity}
                </Text>

                <View style={styles.activityCard}>
                  <View style={styles.activityItem}>
                    <Pressable
                      style={styles.activityItem}
                      onPress={() => router.push('/riwayat')}
                    >
                      <View style={styles.activityInformation}>
                        <Text style={styles.activityNumber}>
                          {loading ? '—' : totalIdentified}
                        </Text>

                        <Text style={styles.activityLabel}>
                          {text.identified}
                        </Text>
                      </View>

                      <Feather
                        name="camera"
                        size={23}
                        color="#83D5AE"
                      />
                    </Pressable>
                  </View>

                  <View style={styles.activityDivider} />

                  <Pressable
                    style={styles.activityItem}
                    onPress={() => router.push('/riwayat')}
                  >
                    <View style={styles.activityInformation}>
                      <Text style={styles.activityNumber}>
                        {loading ? '—' : totalFavorites}
                      </Text>

                      <Text style={styles.activityLabel}>
                        {text.favorites}
                      </Text>
                    </View>

                    <Feather
                      name="heart"
                      size={23}
                      color="#83D5AE"
                    />
                  </Pressable>
                </View>
              </View>

              {/* RIWAYAT TERBARU */}
              <View style={styles.recentSection}>
                <View style={styles.sectionHeading}>
                  <Text style={styles.sectionTitle}>
                    {text.recent}
                  </Text>

                  <Pressable onPress={() => router.push('/riwayat')}>
                    <Text style={styles.sectionLink}>
                      {text.seeAll}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.recentList}>
                  {loading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator color={c.accent} />
                      <Text style={styles.emptyText}>
                        {text.loading}
                      </Text>
                    </View>
                  ) : recentItems.length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <Feather
                        name="inbox"
                        size={25}
                        color={c.secondary}
                      />
                      <Text style={styles.emptyText}>
                        {text.empty}
                      </Text>
                    </View>
                  ) : (
                    recentItems.map((item, index) => (
                      <Pressable
                        key={item.id}
                        style={[
                          styles.resultItem,
                          index !== recentItems.length - 1 &&
                            styles.resultDivider,
                        ]}
                        onPress={() =>
                          router.push({
                            pathname: '/hasil-identifikasi',
                            params: { id: item.id },
                          })
                        }
                      >
                        {item.imageUrl ? (
                          <Image
                            source={{ uri: item.imageUrl }}
                            style={styles.resultPhoto}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.resultPlaceholder}>
                            <Feather
                              name="image"
                              size={21}
                              color={c.secondary}
                            />
                          </View>
                        )}

                        <View style={styles.resultInformation}>
                          <Text
                            style={styles.resultTitle}
                            numberOfLines={1}
                          >
                            {item.object_name || text.unknown}
                          </Text>

                          <Text
                            style={styles.resultMetadata}
                            numberOfLines={1}
                          >
                            {item.is_uncertain
                              ? text.uncertain
                              : item.material_type || '—'}
                            {' · '}
                            {formatDate(item.created_at)}
                          </Text>

                          {item.category ? (
                            <View style={styles.categoryBadge}>
                              <Text
                                style={styles.categoryBadgeText}
                                numberOfLines={1}
                              >
                                {item.category}
                              </Text>
                            </View>
                          ) : null}
                        </View>

                        <Feather
                          name="chevron-right"
                          size={19}
                          color={c.secondary}
                        />
                      </Pressable>
                    ))
                  )}
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(
  colors: typeof lightColors,
  horizontalPadding: number,
  isDesktop: boolean,
) {
  return StyleSheet.create({
    container: {
      flex: 1,
    },

    scrollContent: {
      flexGrow: 1,
      alignItems: 'center',
      paddingHorizontal: horizontalPadding,
      paddingBottom: 35,
    },

    pageContent: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      gap: isDesktop ? 27 : 24,
    },

    welcome: {
      paddingTop: 25,
      gap: 8,
    },

    eyebrow: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.accent,
      letterSpacing: 1.2,
    },

    welcomeTitle: {
      fontSize: 28,
      fontWeight: '800',
      color: colors.text,
      lineHeight: isDesktop ? 36 : 34,
      letterSpacing: -0.7,
    },

    welcomeDescription: {
      fontSize: 14,
      color: colors.secondary,
      lineHeight: 21,
    },

    mainLayout: {
      width: '100%',
      flexDirection: isDesktop ? 'row' : 'column',
      alignItems: 'stretch',
      gap: isDesktop ? 26 : 24,
    },

    leftColumn: {
      flex: 1,
      minWidth: 0,
    },

    rightColumn: {
      flex: 1,
      minWidth: 0,
      gap: 25,
    },

    identifyCard: {
      width: '100%',
      padding: 15,
      gap: 14,
      borderRadius: 19,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },

    scanPreview: {
      position: 'relative',
      width: '100%',
      height: isDesktop ? 285 : 190,
      overflow: 'hidden',
      borderRadius: 14,
      backgroundColor: '#E9F3EC',
      alignItems: 'center',
      justifyContent: 'center',
    },

    scanPhoto: {
      width: '100%',
      height: '100%',
    },

    technologyBadge: {
      position: 'absolute',
      top: 12,
      left: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      height: 21,
      borderRadius: 20,
      backgroundColor: '#FFFFFF',
    },

    badgeText: {
      fontSize: 9,
      fontWeight: '600',
      color: '#174F3B',
    },

    scanArea: {
      position: 'absolute',
      top: 15,
      left: '50%',
      width: 102,
      height: 120,
      marginLeft: -51,
      borderWidth: 1.5,
      borderColor: '#236B4A',
      borderRadius: 16,
    },

    scanLine: {
      position: 'absolute',
      top: 79,
      left: '50%',
      width: 122,
      height: 1,
      marginLeft: -61,
      backgroundColor: '#236B4A',
      opacity: 0.65,
    },

    identifyDescription: {
      gap: 7,
    },

    identifyTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },

    identifyText: {
      fontSize: 12,
      lineHeight: 19,
      color: colors.secondary,
    },

    identifyButton: {
      height: 49,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      borderRadius: 13,
      backgroundColor: '#174F3B',
    },

    identifyButtonText: {
      fontSize: 13,
      fontWeight: '600',
      color: '#FFFFFF',
    },

    buttonPressed: {
      opacity: 0.85,
    },

    activitySection: {
      gap: 12,
    },

    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },

    activityCard: {
      width: '100%',
      minHeight: 92,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderRadius: 17,
      backgroundColor: '#174F3B',
    },

    activityItem: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },

    activityInformation: {
      flex: 1,
      gap: 4,
    },

    activityNumber: {
      fontSize: 27,
      fontWeight: '800',
      color: '#FFFFFF',
      lineHeight: 32,
    },

    activityLabel: {
      fontSize: 11,
      color: '#D4E9DC',
    },

    activityDivider: {
      width: 1,
      height: 42,
      backgroundColor: '#FFFFFF45',
      marginHorizontal: 17,
    },

    recentSection: {
      gap: 12,
    },

    sectionHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 22,
    },

    sectionLink: {
      fontSize: 11,
      fontWeight: '600',
      color: '#64B995',
    },

    recentList: {
      width: '100%',
    },

    resultItem: {
      minHeight: 88,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 11,
    },

    resultDivider: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },

    resultPhoto: {
      width: 59,
      height: 59,
      borderRadius: 12,
      backgroundColor: colors.surfaceSecondary,
    },

    resultPlaceholder: {
      width: 59,
      height: 59,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSecondary,
    },

    resultInformation: {
      flex: 1,
      minWidth: 0,
      alignItems: 'flex-start',
      gap: 5,
    },

    resultTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },

    resultMetadata: {
      fontSize: 10,
      color: colors.secondary,
    },

    categoryBadge: {
      maxWidth: '100%',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 20,
      backgroundColor: colors.surfaceSecondary,
    },

    categoryBadgeText: {
      fontSize: 9,
      fontWeight: '600',
      color: colors.accent,
    },

    loadingContainer: {
      minHeight: 120,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 10,
    },

    emptyContainer: {
      minHeight: 130,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 10,
    },

    emptyText: {
      fontSize: 12,
      color: colors.secondary,
      textAlign: 'center',
    },
  });
}