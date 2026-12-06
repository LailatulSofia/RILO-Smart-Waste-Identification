
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import RiloHeader from '@/components/rilo-header';
import { darkColors, lightColors } from '@/constants/theme';
import { useAppSettings } from '@/contexts/app-settings-context';
import { supabase } from '@/lib/supabase';

const MAX_CONTENT_WIDTH = 1348;

type Category =
  | 'Organik'
  | 'Daur Ulang'
  | 'Residu'
  | 'B3/Khusus';

type FilterKey = 'Semua' | Category | 'Favorit';

type HistoryTranslation = {
  object_name?: string;
  material_type?: string;
};

type HistoryTranslations = {
  id?: HistoryTranslation;
  en?: HistoryTranslation;
};

type HistoryItem = {
  id: string;
  user_id: string;
  object_name: string;
  material_type: string;
  category: string;
  is_uncertain: boolean;
  image_path: string | null;
  created_at: string;
  is_favorite: boolean;
  image_url: string | null;
  translations?: HistoryTranslations | null;
};

type DialogState = {
  visible: boolean;
  type: 'confirm' | 'success' | 'error';
  title: string;
  message: string;
  itemId?: string;
};

const FILTERS: FilterKey[] = [
  'Semua',
  'Daur Ulang',
  'Organik',
  'Residu',
  'B3/Khusus',
  'Favorit',
];

export default function RiwayatScreen() {
  const { themeMode, language } = useAppSettings();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isDark = themeMode === 'dark';
  const isEnglish = language === 'en';
  const c = isDark ? darkColors : lightColors;

  const isDesktop = width >= 1000;
  const horizontalPadding = width < 360 ? 17 : width < 600 ? 20 : 28;

  const [records, setRecords] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('Semua');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [dialog, setDialog] = useState<DialogState>({
    visible: false,
    type: 'success',
    title: '',
    message: '',
  });

  const text = {
    eyebrow: isEnglish ? 'YOUR ACTIVITY' : 'AKTIVITASMU',
    title: isEnglish ? 'Your History' : 'Jejak Langkahmu',
    description: isEnglish
      ? 'All your waste identification results are saved here.'
      : 'Semua hasil identifikasi sampah tersimpan di sini.',
    identified: isEnglish ? 'Identified Waste' : 'Sampah Teridentifikasi',
    favorites: isEnglish ? 'Favorites' : 'Favorit',
    searchPlaceholder: isEnglish
      ? 'Search object or material...'
      : 'Cari objek atau material...',
    all: isEnglish ? 'All' : 'Semua',
    recyclable: isEnglish ? 'Recyclable' : 'Daur Ulang',
    organic: isEnglish ? 'Organic' : 'Organik',
    residual: isEnglish ? 'Residual' : 'Residu',
    hazardous: isEnglish ? 'Hazardous' : 'B3/Khusus',
    favoriteFilter: isEnglish ? 'Favorites' : 'Favorit',
    resultCount: isEnglish ? 'identification results' : 'hasil identifikasi',
    noResults: isEnglish ? 'No results found' : 'Tidak ada hasil ditemukan',
    noResultsDescription: isEnglish
      ? 'Try another keyword or change the selected filter.'
      : 'Coba kata kunci lain atau ubah filter yang dipilih.',
    emptyTitle: isEnglish
      ? 'No identification history yet'
      : 'Belum ada riwayat identifikasi',
    emptyDescription: isEnglish
      ? 'Start identifying waste and your results will appear here.'
      : 'Mulai identifikasi sampah dan hasilnya akan muncul di sini.',
    startIdentify: isEnglish ? 'Start Identification' : 'Mulai Identifikasi',
    unknown: isEnglish ? 'Unknown object' : 'Objek tidak dikenal',
    uncertain: isEnglish
      ? 'Could not be identified with certainty'
      : 'Identifikasi belum dapat dipastikan',
    noMaterial: isEnglish ? 'Material not available' : 'Material tidak tersedia',
    loading: isEnglish ? 'Loading history...' : 'Memuat riwayat...',
    retry: isEnglish ? 'Try Again' : 'Coba Lagi',
    favoriteAdded: isEnglish
      ? 'Added to favorites.'
      : 'Ditambahkan ke favorit.',
    favoriteRemoved: isEnglish
      ? 'Removed from favorites.'
      : 'Dihapus dari favorit.',
    delete: isEnglish ? 'Delete' : 'Hapus',
    cancel: isEnglish ? 'Cancel' : 'Batal',
    confirmDelete: isEnglish ? 'Delete this history?' : 'Hapus riwayat ini?',
    confirmDeleteDescription: isEnglish
      ? 'This identification record will be permanently deleted.'
      : 'Data hasil identifikasi ini akan dihapus secara permanen.',
    deleteSuccess: isEnglish ? 'History deleted' : 'Riwayat dihapus',
    deleteSuccessDescription: isEnglish
      ? 'The identification record has been deleted.'
      : 'Data hasil identifikasi berhasil dihapus.',
    deleteError: isEnglish ? 'Could not delete history' : 'Gagal menghapus riwayat',
    deleteErrorDescription: isEnglish
      ? 'Please try again.'
      : 'Silakan coba kembali.',
    loadError: isEnglish
      ? 'Could not load identification history.'
      : 'Gagal memuat riwayat identifikasi.',
    close: isEnglish ? 'Close' : 'Tutup',
    today: isEnglish ? 'Today' : 'Hari ini',
    yesterday: isEnglish ? 'Yesterday' : 'Kemarin',
  };

  const getFilterLabel = (filter: FilterKey) => {
    const labels: Record<FilterKey, string> = {
      Semua: text.all,
      'Daur Ulang': text.recyclable,
      Organik: text.organic,
      Residu: text.residual,
      'B3/Khusus': text.hazardous,
      Favorit: text.favoriteFilter,
    };

    return labels[filter];
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      Organik: text.organic,
      'Daur Ulang': text.recyclable,
      Residu: text.residual,
      'B3/Khusus': text.hazardous,
    };

    return labels[category] ?? category;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();

    const isToday = date.toDateString() === now.toDateString();

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);

    const isYesterday =
      date.toDateString() === yesterday.toDateString();

    const dayLabel = isToday
      ? text.today
      : isYesterday
        ? text.yesterday
        : date.toLocaleDateString(isEnglish ? 'en-US' : 'id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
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

  const fetchHistory = useCallback(async () => {
    try {
      setError("");

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      let user = sessionData.session?.user ?? null;

      if (!user) {
        const { data, error: authError } =
          await supabase.auth.signInAnonymously();

        if (authError) throw authError;
        user = data.user;
      }

      if (!user) {
        throw new Error("User session not found");
      }

      const { data, error: queryError } = await supabase
        .from("riwayat_identifikasi")
        .select(
          "id, user_id, object_name, material_type, category, is_uncertain, image_path, created_at, is_favorite, translations"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;

      const rows = data ?? [];

      const recordsWithImages: HistoryItem[] = await Promise.all(
        rows.map(async (record) => {
          let imageUrl: string | null = null;

          if (record.image_path) {
            const { data: imageData } = await supabase.storage
              .from("foto-sampah")
              .createSignedUrl(record.image_path, 3600);

            imageUrl = imageData?.signedUrl ?? null;
          }

          const translationsData =
            record.translations as HistoryTranslations | null;

          const localized =
            language === "en"
              ? translationsData?.en
              : translationsData?.id;

          const fallback = translationsData?.id;

          const selected = localized || fallback;

          return {
            id: record.id,
            user_id: record.user_id,

            object_name:
              selected?.object_name ||
              record.object_name ||
              (isEnglish ? "Unknown object" : "Objek tidak dikenal"),

            material_type:
              selected?.material_type ||
              record.material_type ||
              "",

            category: record.category || "",
            is_uncertain: record.is_uncertain ?? false,
            image_path: record.image_path,
            created_at: record.created_at,
            is_favorite: record.is_favorite ?? false,
            image_url: imageUrl,
            translations: translationsData,
          };
        }),
      );

      setRecords(recordsWithImages);
    } catch (err) {
      console.error("Gagal memuat riwayat:", err);
      setError(text.loadError);
    }
  }, [isEnglish, language, text.loadError]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const load = async () => {
        setLoading(true);
        await fetchHistory();
        if (active) setLoading(false);
      };

      load();

      return () => {
        active = false;
      };
    }, [fetchHistory]),
  );

  const totalIdentified = records.length;
  const totalFavorites = records.filter(
    (item) => item.is_favorite,
  ).length;

  const filteredRecords = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase();

    return records.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.object_name.toLocaleLowerCase().includes(keyword) ||
        item.material_type.toLocaleLowerCase().includes(keyword) ||
        item.category.toLocaleLowerCase().includes(keyword);

      const matchesFilter =
        activeFilter === 'Semua'
          ? true
          : activeFilter === 'Favorit'
            ? item.is_favorite
            : item.category === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [records, search, activeFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchHistory();
    setRefreshing(false);
  };

  const toggleFavorite = async (item: HistoryItem) => {
    if (processingId) return;

    const nextValue = !item.is_favorite;
    setProcessingId(item.id);

    try {
      const { error: updateError } = await supabase
        .from('riwayat_identifikasi')
        .update({ is_favorite: nextValue })
        .eq('id', item.id);

      if (updateError) throw updateError;

      setRecords((current) =>
        current.map((record) =>
          record.id === item.id
            ? { ...record, is_favorite: nextValue }
            : record,
        ),
      );
    } catch (err) {
      console.error('Gagal memperbarui favorit:', err);

      setDialog({
        visible: true,
        type: 'error',
        title: isEnglish ? 'Update failed' : 'Gagal memperbarui',
        message: isEnglish
          ? 'Could not update favorite status. Please try again.'
          : 'Status favorit gagal diperbarui. Silakan coba lagi.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const askDelete = (item: HistoryItem) => {
    setDialog({
      visible: true,
      type: 'confirm',
      title: text.confirmDelete,
      message: text.confirmDeleteDescription,
      itemId: item.id,
    });
  };

  const deleteHistory = async () => {
    const itemId = dialog.itemId;
    if (!itemId || processingId) return;

    const item = records.find((record) => record.id === itemId);
    if (!item) return;

    setDialog((current) => ({ ...current, visible: false }));
    setProcessingId(itemId);

    try {
      const { error: deleteError } = await supabase
        .from('riwayat_identifikasi')
        .delete()
        .eq('id', itemId);

      if (deleteError) throw deleteError;

      setRecords((current) =>
        current.filter((record) => record.id !== itemId),
      );

      if (item.image_path) {
        const { error: storageError } = await supabase.storage
          .from('foto-sampah')
          .remove([item.image_path]);

        if (storageError) {
          console.warn(
            'Data terhapus, tetapi foto gagal dihapus:',
            storageError,
          );
        }
      }

      setDialog({
        visible: true,
        type: 'success',
        title: text.deleteSuccess,
        message: text.deleteSuccessDescription,
      });
    } catch (err) {
      console.error('Gagal menghapus riwayat:', err);

      setDialog({
        visible: true,
        type: 'error',
        title: text.deleteError,
        message: text.deleteErrorDescription,
      });
    } finally {
      setProcessingId(null);
    }
  };

  const openDetail = (id: string) => {
    router.push({
      pathname: '/hasil-identifikasi',
      params: { id, from: 'riwayat' },
    });
  };

  const getCategoryColors = (category: string) => {
    switch (category) {
      case 'Organik':
        return {
          background: isDark ? '#3B3525' : '#F2EBDD',
          text: isDark ? '#E8C77F' : '#99752D',
        };
      case 'Daur Ulang':
        return {
          background: isDark ? '#203D2C' : '#E5F1E8',
          text: isDark ? '#8DD2A8' : '#236B4A',
        };
      case 'B3/Khusus':
        return {
          background: isDark ? '#472D2B' : '#FBE9E5',
          text: isDark ? '#F0A394' : '#B65D48',
        };
      default:
        return {
          background: isDark ? '#303A34' : '#ECEFED',
          text: isDark ? '#B6C3BA' : '#65746A',
        };
    }
  };

  const styles = useMemo(
    () => createStyles(c, horizontalPadding, isDesktop, isDark),
    [c, horizontalPadding, isDesktop, isDark],
  );

  const showEmpty = !loading && !error && records.length === 0;
  const showNoResults =
    !loading && !error && records.length > 0 && filteredRecords.length === 0;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <RiloHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 18) + 28 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.pageContent}>
          {/* PAGE HEADING */}
          <View style={styles.welcome}>
            <Text style={styles.eyebrow}>{text.eyebrow}</Text>
            <Text style={styles.pageTitle}>{text.title}</Text>
            <Text style={styles.pageDescription}>
              {text.description}
            </Text>
          </View>

          {/* STATISTICS */}
          <View style={styles.statisticsSection}>
            <Text style={styles.sectionTitle}>
              {isEnglish ? 'Your Activity' : 'Aktivitasmu'}
            </Text>

            <View style={styles.statisticsCard}>
              <View style={styles.statisticItem}>
                <View style={styles.statisticInformation}>
                  <Text style={styles.statisticNumber}>
                    {loading ? '—' : totalIdentified}
                  </Text>
                  <Text style={styles.statisticLabel}>
                    {text.identified}
                  </Text>
                </View>

                <Feather
                  name="camera"
                  size={23}
                  color="#83D5AE"
                />
              </View>

              <View style={styles.statisticsDivider} />

              <View style={styles.statisticItem}>
                <View style={styles.statisticInformation}>
                  <Text style={styles.statisticNumber}>
                    {loading ? '—' : totalFavorites}
                  </Text>
                  <Text style={styles.statisticLabel}>
                    {text.favorites}
                  </Text>
                </View>

                <Feather
                  name="heart"
                  size={23}
                  color="#83D5AE"
                />
              </View>
            </View>
          </View>

          {/* SEARCH */}
          <View style={styles.searchContainer}>
            <Feather
              name="search"
              size={18}
              color={c.secondary}
            />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={text.searchPlaceholder}
              placeholderTextColor={c.secondary}
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
            />

            {search.length > 0 && (
              <Pressable
                onPress={() => setSearch('')}
                hitSlop={10}
              >
                <Feather
                  name="x-circle"
                  size={17}
                  color={c.secondary}
                />
              </Pressable>
            )}
          </View>

          {/* FILTERS */}
          <View style={styles.filterSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterList}
            >
              {FILTERS.map((filter) => {
                const selected = activeFilter === filter;

                return (
                  <Pressable
                    key={filter}
                    onPress={() => setActiveFilter(filter)}
                    style={[
                      styles.filterChip,
                      selected && styles.filterChipActive,
                    ]}
                  >
                    {filter === 'Favorit' && (
                      <Feather
                        name="heart"
                        size={13}
                        color={selected ? '#FFFFFF' : c.secondary}
                      />
                    )}

                    <Text
                      style={[
                        styles.filterText,
                        selected && styles.filterTextActive,
                      ]}
                    >
                      {getFilterLabel(filter)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* HISTORY LIST HEADING */}
          <View style={styles.listHeading}>
            <View style={styles.listHeadingLeft}>
              <Text style={styles.sectionTitle}>
                {isEnglish ? 'Identification History' : 'Riwayat Identifikasi'}
              </Text>

              {!loading && !error && records.length > 0 && (
                <Text style={styles.resultCount}>
                  {filteredRecords.length} {text.resultCount}
                </Text>
              )}
            </View>

            <Pressable
              onPress={handleRefresh}
              disabled={refreshing || loading}
              style={styles.refreshButton}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={c.accent} />
              ) : (
                <Feather
                  name="refresh-cw"
                  size={16}
                  color={c.accent}
                />
              )}
            </Pressable>
          </View>

          {/* LOADING */}
          {loading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator size="large" color={c.accent} />
              <Text style={styles.stateTitle}>{text.loading}</Text>
            </View>
          ) : error ? (
            /* ERROR */
            <View style={styles.stateCard}>
              <View style={styles.stateIcon}>
                <Feather
                  name="alert-circle"
                  size={27}
                  color={isDark ? '#F0A394' : '#B65D48'}
                />
              </View>

              <Text style={styles.stateTitle}>{error}</Text>

              <Pressable
                onPress={async () => {
                  setLoading(true);
                  await fetchHistory();
                  setLoading(false);
                }}
                style={styles.primaryButton}
              >
                <Feather name="refresh-cw" size={15} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>
                  {text.retry}
                </Text>
              </Pressable>
            </View>
          ) : showEmpty ? (
            /* EMPTY HISTORY */
            <View style={styles.stateCard}>
              <View style={styles.stateIcon}>
                <Feather
                  name="inbox"
                  size={29}
                  color={c.secondary}
                />
              </View>

              <Text style={styles.stateTitle}>{text.emptyTitle}</Text>
              <Text style={styles.stateDescription}>
                {text.emptyDescription}
              </Text>

              <Pressable
                onPress={() => router.push('/identifikasi')}
                style={styles.primaryButton}
              >
                <Feather name="camera" size={16} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>
                  {text.startIdentify}
                </Text>
              </Pressable>
            </View>
          ) : showNoResults ? (
            /* NO FILTER RESULT */
            <View style={styles.stateCard}>
              <View style={styles.stateIcon}>
                <Feather
                  name="search"
                  size={27}
                  color={c.secondary}
                />
              </View>

              <Text style={styles.stateTitle}>{text.noResults}</Text>
              <Text style={styles.stateDescription}>
                {text.noResultsDescription}
              </Text>

              <Pressable
                onPress={() => {
                  setSearch('');
                  setActiveFilter('Semua');
                }}
                style={styles.resetButton}
              >
                <Text style={styles.resetButtonText}>
                  {isEnglish ? 'Reset Filter' : 'Atur Ulang Filter'}
                </Text>
              </Pressable>
            </View>
          ) : (
            /* HISTORY CARDS */
            <View style={styles.historyList}>
              {filteredRecords.map((item) => {
                const categoryColors = getCategoryColors(item.category);
                const isProcessing = processingId === item.id;

                return (
                  <View key={item.id} style={styles.historyCard}>
                    <Pressable
                      onPress={() => openDetail(item.id)}
                      style={styles.cardMain}
                    >
                      {item.image_url ? (
                        <Image
                          source={{ uri: item.image_url }}
                          style={styles.historyImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.imagePlaceholder}>
                          <Feather
                            name="image"
                            size={24}
                            color={c.secondary}
                          />
                        </View>
                      )}

                      <View style={styles.cardInformation}>
                        <Text
                          style={styles.objectName}
                          numberOfLines={1}
                        >
                          {item.object_name || text.unknown}
                        </Text>

                        <Text
                          style={styles.materialName}
                          numberOfLines={1}
                        >
                          {item.is_uncertain
                            ? text.uncertain
                            : item.material_type || text.noMaterial}
                        </Text>

                        <View style={styles.cardMetadata}>
                          <Feather
                            name="calendar"
                            size={11}
                            color={c.secondary}
                          />
                          <Text style={styles.dateText}>
                            {formatDate(item.created_at)}
                          </Text>
                        </View>

                        {item.category ? (
                          <View
                            style={[
                              styles.categoryBadge,
                              { backgroundColor: categoryColors.background },
                            ]}
                          >
                            <Text
                              style={[
                                styles.categoryBadgeText,
                                { color: categoryColors.text },
                              ]}
                              numberOfLines={1}
                            >
                              {getCategoryLabel(item.category)}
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

                    <View style={styles.cardActions}>
                      <Pressable
                        onPress={() => toggleFavorite(item)}
                        disabled={isProcessing}
                        style={[
                          styles.actionButton,
                          item.is_favorite && styles.favoriteActionActive,
                        ]}
                        hitSlop={5}
                      >
                        {isProcessing ? (
                          <ActivityIndicator
                            size="small"
                            color={c.accent}
                          />
                        ) : (
                          <>
                            <Feather
                              name="heart"
                              size={15}
                              color={
                                item.is_favorite
                                  ? '#D96C72'
                                  : c.secondary
                              }
                            />
                            <Text
                              style={[
                                styles.actionText,
                                item.is_favorite && styles.favoriteActionText,
                              ]}
                            >
                              {item.is_favorite
                                ? text.favoriteFilter
                                : isEnglish
                                  ? 'Add Favorite'
                                  : 'Tambah Favorit'}
                            </Text>
                          </>
                        )}
                      </Pressable>

                      <Pressable
                        onPress={() => askDelete(item)}
                        disabled={isProcessing}
                        style={styles.actionButton}
                        hitSlop={5}
                      >
                        <Feather
                          name="trash-2"
                          size={15}
                          color={isDark ? '#E69A8E' : '#B65D48'}
                        />
                        <Text style={styles.deleteActionText}>
                          {text.delete}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* CUSTOM DIALOG */}
      <Modal
        visible={dialog.visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() =>
          setDialog((current) => ({ ...current, visible: false }))
        }
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View
              style={[
                styles.modalIcon,
                dialog.type === 'error'
                  ? styles.modalIconError
                  : dialog.type === 'confirm'
                    ? styles.modalIconWarning
                    : styles.modalIconSuccess,
              ]}
            >
              <Feather
                name={
                  dialog.type === 'confirm'
                    ? 'trash-2'
                    : dialog.type === 'error'
                      ? 'alert-circle'
                      : 'check-circle'
                }
                size={25}
                color={
                  dialog.type === 'error'
                    ? '#B65D48'
                    : dialog.type === 'confirm'
                      ? '#B58A3A'
                      : '#236B4A'
                }
              />
            </View>

            <Text style={styles.modalTitle}>{dialog.title}</Text>
            <Text style={styles.modalMessage}>{dialog.message}</Text>

            {dialog.type === 'confirm' ? (
              <View style={styles.modalActions}>
                <Pressable
                  onPress={() =>
                    setDialog((current) => ({
                      ...current,
                      visible: false,
                    }))
                  }
                  style={styles.modalCancelButton}
                >
                  <Text style={styles.modalCancelText}>{text.cancel}</Text>
                </Pressable>

                <Pressable
                  onPress={deleteHistory}
                  style={styles.modalDeleteButton}
                >
                  <Feather name="trash-2" size={15} color="#FFFFFF" />
                  <Text style={styles.modalDeleteText}>{text.delete}</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={() =>
                  setDialog((current) => ({
                    ...current,
                    visible: false,
                  }))
                }
                style={styles.modalCloseButton}
              >
                <Text style={styles.modalCloseText}>{text.close}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(
  colors: typeof lightColors,
  horizontalPadding: number,
  isDesktop: boolean,
  isDark: boolean,
) {
  return StyleSheet.create({
    container: {
      flex: 1,
    },

    scrollContent: {
      flexGrow: 1,
      alignItems: 'center',
      paddingHorizontal: horizontalPadding,
    },

    pageContent: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      gap: isDesktop ? 27 : 24,
    },

    // PAGE HEADING — mengikuti Home
    welcome: {
      paddingTop: 25,
      gap: 8,
    },

    eyebrow: {
      fontSize: 10,
      fontWeight: '800',
      color: '#39815B',
      letterSpacing: 1.3,
    },

    pageTitle: {
      fontSize: isDesktop ? 29 : 28,
      fontWeight: '800',
      color: colors.text,
      lineHeight: isDesktop ? 36 : 34,
      letterSpacing: -0.7,
    },

    pageDescription: {
      fontSize: 14,
      color: colors.secondary,
      lineHeight: 21,
    },

    // SECTION
    statisticsSection: {
      gap: 12,
    },

    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },

    // ACTIVITY CARD — mengikuti Home
    statisticsCard: {
      width: '100%',
      minHeight: 92,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderRadius: 17,
      backgroundColor: '#174F3B',
    },

    statisticItem: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },

    statisticInformation: {
      flex: 1,
      gap: 4,
    },

    statisticNumber: {
      fontSize: 27,
      fontWeight: '800',
      color: '#FFFFFF',
      lineHeight: 32,
    },

    statisticLabel: {
      fontSize: 11,
      color: '#D4E9DC',
    },

    statisticsDivider: {
      width: 1,
      height: 42,
      backgroundColor: '#FFFFFF45',
      marginHorizontal: 17,
    },

    // SEARCH
    searchContainer: {
      minHeight: 48,
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      paddingHorizontal: 15,
      borderRadius: 13,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },

    searchInput: {
      flex: 1,
      minWidth: 0,
      paddingVertical: 11,
      fontSize: 13,
      color: colors.text,
    },

    // FILTER
    filterSection: {
      width: '100%',
      marginTop: -9,
    },

    filterList: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingVertical: 2,
    },

    filterChip: {
      minHeight: 36,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      borderRadius: 30,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },

    filterChipActive: {
      backgroundColor: '#174F3B',
      borderColor: '#174F3B',
    },

    filterText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.secondary,
    },

    filterTextActive: {
      color: '#FFFFFF',
    },

    // LIST HEADING
    listHeading: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: -12,
    },

    listHeadingLeft: {
      flex: 1,
      gap: 4,
    },

    resultCount: {
      fontSize: 11,
      color: colors.secondary,
    },

    refreshButton: {
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 11,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },

    // HISTORY CARD
    historyList: {
      width: '100%',
      gap: 12,
    },

    historyCard: {
      width: '100%',
      padding: 13,
      borderRadius: 17,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },

    cardMain: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },

    historyImage: {
      width: 76,
      height: 76,
      borderRadius: 12,
      backgroundColor: colors.surfaceSecondary,
    },

    imagePlaceholder: {
      width: 76,
      height: 76,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      backgroundColor: colors.surfaceSecondary,
    },

    cardInformation: {
      flex: 1,
      minWidth: 0,
      alignItems: 'flex-start',
      gap: 5,
    },

    objectName: {
      width: '100%',
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },

    materialName: {
      width: '100%',
      fontSize: 11,
      lineHeight: 16,
      color: colors.secondary,
    },

    cardMetadata: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },

    dateText: {
      fontSize: 10,
      color: colors.secondary,
    },

    categoryBadge: {
      maxWidth: '100%',
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 20,
      marginTop: 2,
    },

    categoryBadgeText: {
      fontSize: 9,
      fontWeight: '700',
    },

    // CARD ACTIONS
    cardActions: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },

    actionButton: {
      minHeight: 30,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 7,
    },

    favoriteActionActive: {
      backgroundColor: isDark ? '#39282A' : '#FBEDEE',
      borderRadius: 8,
    },

    actionText: {
      fontSize: 10,
      fontWeight: '600',
      color: colors.secondary,
    },

    favoriteActionText: {
      color: '#D96C72',
    },

    deleteActionText: {
      fontSize: 10,
      fontWeight: '600',
      color: isDark ? '#E69A8E' : '#B65D48',
    },

    // EMPTY / LOADING / ERROR
    stateCard: {
      width: '100%',
      minHeight: 230,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 22,
      paddingVertical: 28,
      gap: 12,
      borderRadius: 17,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },

    stateIcon: {
      width: 58,
      height: 58,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 18,
      backgroundColor: colors.surfaceSecondary,
      marginBottom: 3,
    },

    stateTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },

    stateDescription: {
      maxWidth: 330,
      fontSize: 12,
      lineHeight: 19,
      color: colors.secondary,
      textAlign: 'center',
    },

    primaryButton: {
      minHeight: 43,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 18,
      marginTop: 5,
      borderRadius: 11,
      backgroundColor: '#174F3B',
    },

    primaryButtonText: {
      fontSize: 12,
      fontWeight: '600',
      color: '#FFFFFF',
    },

    resetButton: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      marginTop: 3,
    },

    resetButtonText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.accent,
    },

    // MODAL
    modalOverlay: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      backgroundColor: '#00000080',
    },

    modalCard: {
      width: '100%',
      maxWidth: 390,
      alignItems: 'center',
      padding: 23,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },

    modalIcon: {
      width: 56,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 18,
      marginBottom: 15,
    },

    modalIconError: {
      backgroundColor: isDark ? '#472D2B' : '#FBE9E5',
    },

    modalIconWarning: {
      backgroundColor: isDark ? '#443923' : '#F7F0DF',
    },

    modalIconSuccess: {
      backgroundColor: isDark ? '#203D2C' : '#E5F1E8',
    },

    modalTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },

    modalMessage: {
      fontSize: 12,
      lineHeight: 19,
      color: colors.secondary,
      textAlign: 'center',
      marginTop: 8,
    },

    modalActions: {
      width: '100%',
      flexDirection: 'row',
      gap: 10,
      marginTop: 22,
    },

    modalCancelButton: {
      flex: 1,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 11,
      backgroundColor: colors.surfaceSecondary,
    },

    modalCancelText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },

    modalDeleteButton: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      borderRadius: 11,
      backgroundColor: '#B65D48',
    },

    modalDeleteText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#FFFFFF',
    },

    modalCloseButton: {
      width: '100%',
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 22,
      borderRadius: 11,
      backgroundColor: '#174F3B',
    },

    modalCloseText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });
}
