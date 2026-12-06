
import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAppSettings } from "@/contexts/app-settings-context";
import { lightColors, darkColors } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

type ResultLanguage = {
  object_name?: string;
  material_type?: string;
  material_characteristics?: string[];
  management_guide?: string[];
  tips?: string[];
};

type IdentificationResult = {
  id: string;
  object_name: string;
  material_type: string;
  category: string;
  is_uncertain: boolean;
  material_characteristics: string[] | null;
  management_guide: string[] | null;
  tips: string[] | null;
  image_path: string;
  created_at: string;
};

const translations = {
  id: {
    header: "Hasil Identifikasi",
    loading: "Memuat hasil identifikasi...",
    errorTitle: "Hasil Tidak Ditemukan",
    noData: "Data hasil identifikasi tidak tersedia.",
    missingId: "Data identifikasi tidak ditemukan.",
    noSession: "Sesi pengguna tidak ditemukan. Silakan masuk kembali.",
    noResult: "Data hasil identifikasi tidak tersedia.",
    loadError: "Gagal memuat hasil identifikasi.",
    back: "Kembali",
    backIdentification: "Kembali ke Identifikasi",
    backHistory: "Kembali ke Riwayat",
    identifyAgain: "Identifikasi Sampah Lagi",
    aiAnalysis: "HASIL ANALISIS AI",
    material: "Material",
    identified: "Teridentifikasi",
    needsReview: "Perlu Pemeriksaan",
    warning:
      "AI belum sepenuhnya yakin terhadap hasil identifikasi. Periksa kembali objek dan material sebelum melakukan pemilahan.",
    characteristics: "Karakteristik Material",
    management: "Panduan Pemilahan dan Pengelolaan",
    tips: "Tips RILO",
    date: "Waktu Identifikasi",
    noCharacteristics: "Informasi karakteristik material belum tersedia.",
    noManagement: "Panduan pengelolaan belum tersedia untuk hasil identifikasi ini.",
    noTips: "Tips pengelolaan belum tersedia untuk hasil identifikasi ini.",
    noPhoto: "Foto tidak tersedia",
    noDate: "Waktu tidak tersedia",
    categoryOrganic: "Organik",
    categoryRecyclable: "Daur Ulang",
    categoryNonOrganic: "Nonorganik",
    categoryResidue: "Residu",
    categoryB3: "B3 / Khusus",
    categoryUnknown: "Tidak Diketahui",
    footer: "RILO • Smart Waste Identification",
  },
  en: {
    header: "Identification Result",
    loading: "Loading identification result...",
    errorTitle: "Result Not Found",
    noData: "Identification result data is unavailable.",
    missingId: "Identification data was not found.",
    noSession: "User session not found. Please sign in again.",
    noResult: "Identification result data is unavailable.",
    loadError: "Failed to load identification result.",
    back: "Back",
    backIdentification: "Back to Identification",
    backHistory: "Back to History",
    identifyAgain: "Identify Another Waste",
    aiAnalysis: "AI ANALYSIS RESULT",
    material: "Material",
    identified: "Identified",
    needsReview: "Needs Review",
    warning:
      "The AI is not completely certain about this identification. Please check the object and material before sorting it.",
    characteristics: "Material Characteristics",
    management: "Sorting and Waste Management Guide",
    tips: "RILO Tips",
    date: "Identification Date",
    noCharacteristics: "Material characteristics are not available.",
    noManagement: "Management guidance is not available for this result.",
    noTips: "Management tips are not available for this result.",
    noPhoto: "Photo is unavailable",
    noDate: "Date is unavailable",
    categoryOrganic: "Organic",
    categoryRecyclable: "Recyclable",
    categoryNonOrganic: "Non-organic",
    categoryResidue: "Residual",
    categoryB3: "Hazardous / Special",
    categoryUnknown: "Unknown",
    footer: "RILO • Smart Waste Identification",
  },
};

export default function HasilIdentifikasiScreen() {
  const { id, from } = useLocalSearchParams<{
    id: string;
    from?: string;
  }>();

  const insets = useSafeAreaInsets();

  const { themeMode, language } = useAppSettings();

  // Default Aplikasi menggunakan tampilan konten terang.
  const isDark = themeMode === "dark";
  const c = isDark ? darkColors : lightColors;
  const text = language === "en" ? translations.en : translations.id;

  const secondaryTextColor = isDark ? "#B7C8BE" : "#708077";
  const accentColor = isDark ? "#8BC9A8" : "#236B4A";

  const [result, setResult] =
    useState<IdentificationResult | null>(null);

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  // Memuat hasil identifikasi dari Supabase.
  const loadResult = useCallback(async () => {
    const resultId = Array.isArray(id) ? id[0] : id;

    if (!resultId) {
      setError(text.missingId);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);
      setImageUrl(null);
      setImageError(false);

      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!sessionData.session) {
        throw new Error(text.noSession);
      }

      const { data, error: queryError } = await supabase
        .from("riwayat_identifikasi")
        .select("*")
        .eq("id", resultId)
        .single();

      if (queryError) throw queryError;
      if (!data) throw new Error(text.noResult);

      // Ambil konten berdasarkan bahasa aplikasi.
      const allTranslations = data.translations as
        | { id?: ResultLanguage; en?: ResultLanguage }
        | null;

      const localized =
        language === "en"
          ? allTranslations?.en
          : allTranslations?.id;

      // Fallback untuk data lama yang belum mempunyai translations.
      const fallback = allTranslations?.id;

      const selected = localized || fallback;

      setResult({
        id: data.id,
        object_name:
          selected?.object_name ||
          data.object_name ||
          text.categoryUnknown,

        material_type:
          selected?.material_type ||
          data.material_type ||
          text.categoryUnknown,

        category: data.category || "Tidak diketahui",
        is_uncertain: Boolean(data.is_uncertain),

        material_characteristics:
          selected?.material_characteristics ||
          data.material_characteristics ||
          [],

        management_guide:
          selected?.management_guide ||
          data.management_guide ||
          [],

        tips:
          selected?.tips ||
          data.tips ||
          [],

        image_path: data.image_path || "",
        created_at: data.created_at || "",
      });

      if (data.image_path) {
        const {
          data: imageData,
          error: imageStorageError,
        } = await supabase.storage
          .from("foto-sampah")
          .createSignedUrl(data.image_path, 3600);

        if (imageStorageError) {
          console.error("GAGAL MEMUAT FOTO:", imageStorageError);
        } else if (imageData?.signedUrl) {
          setImageUrl(imageData.signedUrl);
        }
      }

      console.log(
        "HASIL IDENTIFIKASI BERHASIL DIMUAT:",
        {
          id: data.id,
          language,
          translations: data.translations,
        },
      );
    } catch (err: any) {
      console.error("GAGAL MEMUAT HASIL:", err);
      setError(err?.message || text.loadError);
    } finally {
      setLoading(false);
    }
  }, [id, language, text]);

  useEffect(() => {
    loadResult();
  }, [loadResult]);

  // Navigasi kembali.
  const handleBack = () => {
    if (from === "riwayat") {
      router.replace("/(tabs)/riwayat");
    } else {
      router.replace("/(tabs)/identifikasi");
    }
  };

  // Warna dan nama kategori.
  const getCategoryInfo = (category: string) => {
    switch (category) {
      case "Organik":
        return {
          label: text.categoryOrganic,
          background: isDark ? "#203D2D" : "#E8F3E9",
          color: isDark ? "#9BD5A9" : "#287348",
        };

      case "Daur Ulang":
        return {
          label: text.categoryRecyclable,
          background: isDark ? "#203C34" : "#E4F1E8",
          color: isDark ? "#91CFB0" : "#236B4A",
        };

      case "Nonorganik":
      case "Non-organik":
        return {
          label: text.categoryNonOrganic,
          background: isDark ? "#203C34" : "#E4F1E8",
          color: isDark ? "#91CFB0" : "#236B4A",
        };

      case "Residu":
        return {
          label: text.categoryResidue,
          background: isDark ? "#42382A" : "#F3EDE4",
          color: isDark ? "#E5C18A" : "#96713F",
        };

      case "B3/Khusus":
      case "B3":
        return {
          label: text.categoryB3,
          background: isDark ? "#462D2C" : "#F9E9E7",
          color: isDark ? "#F0A49B" : "#B34E43",
        };

      default:
        return {
          label: text.categoryUnknown,
          background: c.surfaceSecondary,
          color: secondaryTextColor,
        };
    }
  };

  // Format tanggal mengikuti bahasa aplikasi.
  const formatDate = (date: string) => {
    if (!date) return text.noDate;

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return text.noDate;
    }

    return parsedDate.toLocaleString(
      language === "en" ? "en-US" : "id-ID",
      {
        dateStyle: "long",
        timeStyle: "short",
      },
    );
  };

  // LOADING.
  if (loading) {
    return (
      <View
        style={[
          styles.centerContainer,
          {
            backgroundColor: c.background,
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <ActivityIndicator size="large" color={accentColor} />

        <Text style={[styles.loadingText, { color: secondaryTextColor }]}>
          {text.loading}
        </Text>
      </View>
    );
  }

  // ERROR.
  if (error || !result) {
    return (
      <View
        style={[
          styles.centerContainer,
          {
            backgroundColor: c.background,
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View
          style={[
            styles.errorIcon,
            { backgroundColor: c.surfaceSecondary },
          ]}
        >
          <Feather
            name="alert-circle"
            size={34}
            color="#C65B4B"
          />
        </View>

        <Text style={[styles.errorTitle, { color: c.text }]}>
          {text.errorTitle}
        </Text>

        <Text style={[styles.errorText, { color: secondaryTextColor }]}>
          {error || text.noData}
        </Text>

        <Pressable
          style={styles.backButton}
          onPress={handleBack}
        >
          <Feather name="arrow-left" size={16} color="#FFFFFF" />
          <Text style={styles.backButtonText}>
            {text.backIdentification}
          </Text>
        </Pressable>
      </View>
    );
  }

  const categoryInfo = getCategoryInfo(result.category);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: c.background },
      ]}
    >
      {/* HEADER MENGIKUTI HALAMAN TENTANG RILO */}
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
            onPress={handleBack}
            style={styles.headerBackButton}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={text.back}
          >
            <Feather name="arrow-left" size={21} color={c.text} />
          </Pressable>

          <Text
            style={[styles.headerTitle, { color: c.text }]}
          >
            {text.header}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: Math.max(insets.bottom, 16) + 25,
          },
        ]}
      >
        {/* FOTO OBJEK */}
        <View
          style={[
            styles.photoContainer,
            {
              backgroundColor: c.surfaceSecondary,
              borderColor: c.border,
            },
          ]}
        >
          {imageUrl && !imageError ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.photo}
              resizeMode="cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Feather
                name="image"
                size={38}
                color={secondaryTextColor}
              />

              <Text
                style={[
                  styles.placeholderText,
                  { color: secondaryTextColor },
                ]}
              >
                {text.noPhoto}
              </Text>
            </View>
          )}
        </View>

        {/* INFORMASI UTAMA */}
        <View style={styles.mainSection}>
          <Text style={[styles.eyebrow, { color: accentColor }]}>
            {text.aiAnalysis}
          </Text>

          <Text style={[styles.objectName, { color: c.text }]}>
            {result.object_name}
          </Text>

          <Text style={[styles.materialText, { color: secondaryTextColor }]}>
            {text.material}: {result.material_type}
          </Text>

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: categoryInfo.background },
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  { color: categoryInfo.color },
                ]}
              >
                {categoryInfo.label}
              </Text>
            </View>

            <View
              style={[
                styles.confidenceBadge,
                {
                  backgroundColor: result.is_uncertain
                    ? isDark
                      ? "#443823"
                      : "#FFF0D9"
                    : isDark
                      ? "#203D2D"
                      : "#E5F3E9",
                },
              ]}
            >
              <Text
                style={[
                  styles.confidenceText,
                  {
                    color: result.is_uncertain
                      ? isDark
                        ? "#E7BD79"
                        : "#A66A18"
                      : isDark
                        ? "#9BD5A9"
                        : "#287348",
                  },
                ]}
              >
                {result.is_uncertain
                  ? text.needsReview
                  : text.identified}
              </Text>
            </View>
          </View>

          {result.is_uncertain && (
            <View
              style={[
                styles.warningCard,
                {
                  backgroundColor: isDark ? "#403722" : "#FFF7E8",
                  borderColor: isDark ? "#62502C" : "#F1E2C6",
                },
              ]}
            >
              <Feather
                name="alert-triangle"
                size={17}
                color={isDark ? "#E7BD79" : "#A66A18"}
              />

              <Text
                style={[
                  styles.warningText,
                  { color: isDark ? "#E7BD79" : "#98651E" },
                ]}
              >
                {text.warning}
              </Text>
            </View>
          )}
        </View>

        {/* KARAKTERISTIK MATERIAL */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
            },
          ]}
        >
          <View style={styles.cardHeading}>
            <View
              style={[
                styles.cardIcon,
                { backgroundColor: c.surfaceSecondary },
              ]}
            >
              <Feather name="layers" size={18} color={accentColor} />
            </View>

            <Text style={[styles.cardTitle, { color: c.text }]}>
              {text.characteristics}
            </Text>
          </View>

          {result.material_characteristics?.length ? (
            <View style={styles.pointList}>
              {result.material_characteristics.map((item, index) => (
                <View
                  key={`material-${index}`}
                  style={styles.pointItem}
                >
                  <View
                    style={[
                      styles.bullet,
                      { backgroundColor: accentColor },
                    ]}
                  />

                  <Text
                    style={[
                      styles.pointText,
                      { color: secondaryTextColor },
                    ]}
                  >
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: secondaryTextColor }]}>
              {text.noCharacteristics}
            </Text>
          )}
        </View>

        {/* PANDUAN PENGELOLAAN */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
            },
          ]}
        >
          <View style={styles.cardHeading}>
            <View
              style={[
                styles.cardIcon,
                { backgroundColor: c.surfaceSecondary },
              ]}
            >
              <Feather name="refresh-cw" size={18} color={accentColor} />
            </View>

            <Text style={[styles.cardTitle, { color: c.text }]}>
              {text.management}
            </Text>
          </View>

          {result.management_guide?.length ? (
            <View style={styles.pointList}>
              {result.management_guide.map((item, index) => (
                <View
                  key={`guide-${index}`}
                  style={styles.numberedItem}
                >
                  <View
                    style={[
                      styles.numberCircle,
                      { backgroundColor: c.surfaceSecondary },
                    ]}
                  >
                    <Text style={[styles.numberText, { color: accentColor }]}>
                      {index + 1}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.pointText,
                      { color: secondaryTextColor },
                    ]}
                  >
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: secondaryTextColor }]}>
              {text.noManagement}
            </Text>
          )}
        </View>

        {/* TIPS RILO */}
        <View
          style={[
            styles.tipCard,
            {
              backgroundColor: isDark ? "#20372B" : "#E9F3EC",
              borderColor: isDark ? "#355541" : "#DCE9DE",
            },
          ]}
        >
          <View style={styles.cardHeading}>
            <View
              style={[
                styles.tipIcon,
                { backgroundColor: isDark ? "#2D4938" : "#FFFFFF" },
              ]}
            >
              <Feather name="info" size={18} color={accentColor} />
            </View>

            <Text
              style={[
                styles.tipTitle,
                { color: c.text },
              ]}
            >
              {text.tips}
            </Text>
          </View>

          {result.tips?.length ? (
            <View style={styles.pointList}>
              {result.tips.map((item, index) => (
                <View
                  key={`tip-${index}`}
                  style={styles.pointItem}
                >
                  <View
                    style={[
                      styles.bullet,
                      { backgroundColor: accentColor },
                    ]}
                  />

                  <Text
                    style={[
                      styles.tipText,
                      { color: secondaryTextColor },
                    ]}
                  >
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.tipText, { color: secondaryTextColor }]}>
              {text.noTips}
            </Text>
          )}
        </View>

        {/* WAKTU IDENTIFIKASI */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
            },
          ]}
        >
          <View style={styles.cardHeading}>
            <View
              style={[
                styles.cardIcon,
                { backgroundColor: c.surfaceSecondary },
              ]}
            >
              <Feather name="calendar" size={18} color={accentColor} />
            </View>

            <Text style={[styles.cardTitle, { color: c.text }]}>
              {text.date}
            </Text>
          </View>

          <Text style={[styles.cardDescription, { color: secondaryTextColor }]}>
            {formatDate(result.created_at)}
          </Text>
        </View>

        {/* TOMBOL KEMBALI */}
        <Pressable
          style={styles.bottomBackButton}
          onPress={handleBack}
        >
          <Feather name="arrow-left" size={17} color="#FFFFFF" />

          <Text style={styles.bottomBackButtonText}>
            {from === "riwayat"
              ? text.backHistory
              : text.identifyAgain}
          </Text>
        </Pressable>

        <Text style={[styles.footer, { color: secondaryTextColor }]}>
          {text.footer}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // LOADING DAN ERROR.
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: "500",
  },

  errorIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  errorTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },

  errorText: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 21,
  },

  backButton: {
    marginTop: 22,
    backgroundColor: "#236B4A",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  backButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },

  // HEADER.
  headerSafeArea: {
    borderBottomWidth: 1,
  },

  header: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    gap: 14,
  },

  headerBackButton: {
    width: 35,
    height: 35,
    justifyContent: "center",
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
  },

  // KONTEN.
  content: {
    padding: 24,
    paddingBottom: 35,
    gap: 20,
  },

  photoContainer: {
    width: "100%",
    height: 230,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1.5,
  },

  photo: {
    width: "100%",
    height: "100%",
  },

  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  placeholderText: {
    fontSize: 12,
  },

  // INFORMASI UTAMA.
  mainSection: {
    gap: 9,
  },

  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },

  objectName: {
    fontSize: 26,
    fontWeight: "800",
    lineHeight: 34,
  },

  materialText: {
    fontSize: 13,
    lineHeight: 21,
  },

  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },

  categoryBadge: {
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },

  categoryText: {
    fontSize: 11,
    fontWeight: "700",
  },

  confidenceBadge: {
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },

  confidenceText: {
    fontSize: 11,
    fontWeight: "700",
  },

  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 13,
    borderRadius: 13,
    borderWidth: 1,
    marginTop: 5,
  },

  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 20,
  },

  // KARTU INFORMASI.
  infoCard: {
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 16,
    gap: 14,
    borderWidth: 1.5,
  },

  cardHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  cardIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },

  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 21,
  },

  cardDescription: {
    fontSize: 13,
    lineHeight: 21,
  },

  pointList: {
    gap: 13,
  },

  pointItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },

  bullet: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 7,
  },

  pointText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 21,
  },

  numberedItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },

  numberCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  numberText: {
    fontSize: 11,
    fontWeight: "700",
  },

  emptyText: {
    fontSize: 12,
    lineHeight: 20,
    fontStyle: "italic",
  },

  // TIPS RILO.
  tipCard: {
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 16,
    gap: 14,
    borderWidth: 1.5,
  },

  tipIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },

  tipTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
  },

  tipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 20,
  },

  // TOMBOL DAN FOOTER.
  bottomBackButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: "#236B4A",
    borderRadius: 13,
    paddingVertical: 15,
    marginTop: 3,
  },

  bottomBackButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  footer: {
    textAlign: "center",
    fontSize: 11,
    marginTop: 5,
  },
});
