
import { Feather } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { File as ExpoFile } from "expo-file-system";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppSettings } from "@/contexts/app-settings-context";
import { lightColors } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

type WasteCategory =
  | "Organik"
  | "Daur Ulang"
  | "Residu"
  | "B3/Khusus";

type IdentificationResult = {
  id: string;
  object_name: string;
  material_type: string;
  category: WasteCategory;
  is_uncertain: boolean;
  image_path: string;
  created_at?: string;
};

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function IdentifikasiScreen() {
  const cameraRef = useRef<CameraView>(null);

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const { colors, themeMode, language, t } = useAppSettings();

  // Mengikuti aturan tema aplikasi RILO.
  const pageColors = themeMode === "dark" ? colors : lightColors;

  // Ukuran horizontal header disamakan dengan RiloHeader.
  const horizontalPadding = width < 360 ? 16 : 22;

  const [permission, requestPermission] = useCameraPermissions();

  const [cameraReady, setCameraReady] = useState(false);
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [showTips, setShowTips] = useState(false);

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState("image/jpeg");

  const [uploadedImagePath, setUploadedImagePath] =
    useState<string | null>(null);

  const [identificationResult, setIdentificationResult] =
    useState<IdentificationResult | null>(null);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  const setNewImage = (
    uri: string,
    mimeType?: string | null,
  ) => {
    setImageUri(uri);

    setImageMimeType(
      mimeType && ALLOWED_MIME_TYPES.includes(mimeType)
        ? mimeType
        : "image/jpeg",
    );

    setUploadedImagePath(null);
    setIdentificationResult(null);
    setCameraReady(false);
    setFlashEnabled(false);
  };

  // Mengambil foto langsung dari kamera.
  const takePhoto = async () => {
    if (!cameraRef.current || !cameraReady || isTakingPhoto) {
      return;
    }

    try {
      setIsTakingPhoto(true);

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      if (photo?.uri) {
        setNewImage(photo.uri, "image/jpeg");
      }
    } catch (error) {
      console.error("CAMERA ERROR:", error);
      Alert.alert(t("cameraErrorTitle"), t("cameraErrorMessage"));
    } finally {
      setIsTakingPhoto(false);
    }
  };

  // Mengambil foto dari galeri.
  const openGallery = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          t("galleryPermissionTitle"),
          t("galleryPermissionMessage"),
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        setNewImage(asset.uri, asset.mimeType);
      }
    } catch (error) {
      console.error("GALLERY ERROR:", error);
      Alert.alert(t("errorTitle"), t("galleryErrorMessage"));
    }
  };

  // Kembali ke kamera.
  const resetImage = () => {
    if (isUploading) return;

    setImageUri(null);
    setImageMimeType("image/jpeg");
    setUploadedImagePath(null);
    setIdentificationResult(null);
    setCameraReady(false);
    setFlashEnabled(false);
  };

  // Membaca file foto di perangkat atau browser.
  async function readImageFile(uri: string): Promise<Uint8Array> {
    let imageBytes: Uint8Array;

    if (Platform.OS === "web") {
      const response = await fetch(uri);

      if (!response.ok) {
        throw new Error(
          `Gagal membaca foto di browser. Status: ${response.status}`,
        );
      }

      imageBytes = new Uint8Array(await response.arrayBuffer());
    } else {
      const file = new ExpoFile(uri);
      imageBytes = await file.bytes();
    }

    if (!imageBytes || imageBytes.byteLength === 0) {
      throw new Error("File foto kosong atau tidak dapat dibaca.");
    }

    return imageBytes;
  }

  const isValidCategory = (
    value: string,
  ): value is WasteCategory => {
    return [
      "Organik",
      "Daur Ulang",
      "Residu",
      "B3/Khusus",
    ].includes(value);
  };

  // Upload foto dan menjalankan identifikasi melalui Supabase.
  const uploadImage = async () => {
    if (!imageUri || isUploading || uploadedImagePath) {
      return;
    }

    try {
      setIsUploading(true);

      // 1. Memastikan sesi Supabase tersedia.
      let {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      let session = sessionData.session;

      if (!session) {
        const { data, error } =
          await supabase.auth.signInAnonymously();

        if (error) throw error;
        session = data.session;
      }

      if (!session) {
        throw new Error("Sesi pengguna tidak ditemukan.");
      }

      const userId = session.user.id;

      // 2. Memeriksa format foto.
      if (!ALLOWED_MIME_TYPES.includes(imageMimeType)) {
        throw new Error(
          "Format foto tidak didukung. Gunakan JPG, PNG, atau WEBP.",
        );
      }

      const extension =
        imageMimeType === "image/png"
          ? "png"
          : imageMimeType === "image/webp"
            ? "webp"
            : "jpg";

      // 3. Membaca foto.
      const imageBytes = await readImageFile(imageUri);

      const fileArrayBuffer = imageBytes.buffer.slice(
        imageBytes.byteOffset,
        imageBytes.byteOffset + imageBytes.byteLength,
      ) as ArrayBuffer;

      // 4. Upload ke Supabase Storage.
      const filePath = `${userId}/${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("foto-sampah")
        .upload(filePath, fileArrayBuffer, {
          contentType: imageMimeType,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // 5. Memastikan sesi masih tersedia.
      const {
        data: currentSessionData,
        error: currentSessionError,
      } = await supabase.auth.getSession();

      if (currentSessionError) throw currentSessionError;

      const currentSession = currentSessionData.session;

      if (!currentSession?.access_token) {
        throw new Error(
          "Sesi pengguna tidak ditemukan. Silakan coba kembali.",
        );
      }

      // 6. Memanggil Edge Function dengan bahasa aplikasi.
      const {
        data,
        error: functionError,
      } = await supabase.functions.invoke(
        "identifikasi-sampah",
        {
          headers: {
            Authorization: `Bearer ${currentSession.access_token}`,
          },
          body: {
            image_path: filePath,
            language: language === "en" ? "en" : "id",
          },
        },
      );

      if (functionError) {
        console.error("FUNCTION ERROR:", functionError);

        if (
          functionError.name === "FunctionsHttpError" &&
          functionError.context
        ) {
          try {
            const responseText =
              await functionError.context.clone().text();

            let responseData: any;

            try {
              responseData = JSON.parse(responseText);
            } catch {
              responseData = null;
            }

            throw new Error(
              responseData?.message ||
                responseData?.error ||
                responseText ||
                functionError.message,
            );
          } catch (readError: any) {
            if (
              readError instanceof Error &&
              readError.message !== functionError.message
            ) {
              throw readError;
            }

            throw functionError;
          }
        }

        throw functionError;
      }

      // 7. Memeriksa respons server.
      if (!data?.success || !data?.data) {
        throw new Error(
          data?.message || "Identifikasi gagal dilakukan.",
        );
      }

      const result = data.data;

      if (
        typeof result.id !== "string" ||
        typeof result.object_name !== "string" ||
        typeof result.material_type !== "string" ||
        typeof result.category !== "string" ||
        typeof result.is_uncertain !== "boolean" ||
        !isValidCategory(result.category)
      ) {
        throw new Error(
          "Format hasil identifikasi dari server tidak sesuai.",
        );
      }

      // 8. Menyimpan hasil.
      const savedResult: IdentificationResult = {
        id: result.id,
        object_name: result.object_name,
        material_type: result.material_type,
        category: result.category,
        is_uncertain: result.is_uncertain,
        image_path: result.image_path || filePath,
        created_at: result.created_at,
      };

      setUploadedImagePath(filePath);
      setIdentificationResult(savedResult);

      // 9. Berpindah ke halaman hasil.
      router.replace({
        pathname: "/hasil-identifikasi",
        params: {
          id: savedResult.id,
        },
      });
    } catch (error: any) {
      console.error("IDENTIFIKASI ERROR:", error);

      let errorMessage =
        error?.message || t("identificationErrorMessage");

      if (error?.name === "FunctionsRelayError") {
        errorMessage = t("connectionErrorMessage");
      }

      Alert.alert(t("identificationErrorTitle"), errorMessage);
    } finally {
      setIsUploading(false);
    }
  };

  // Mengaktifkan atau menonaktifkan flash.
  const toggleFlash = () => {
    if (Platform.OS === "web") {
      Alert.alert(
        t("flashUnavailableTitle"),
        t("flashUnavailableMessage"),
      );
      return;
    }

    setFlashEnabled((current) => !current);
  };

  const cameraUnavailable = !permission || !permission.granted;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.cameraArea}>
        {/* KAMERA / FOTO TERPILIH */}
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            mode="picture"
            enableTorch={flashEnabled && Platform.OS !== "web"}
            onCameraReady={() => setCameraReady(true)}
          />
        ) : (
          <View style={styles.permissionScreen}>
            {!permission ? (
              <>
                <ActivityIndicator
                  size="large"
                  color="#D8EEAE"
                />
                <Text style={styles.permissionDescription}>
                  {t("cameraPreparing")}
                </Text>
              </>
            ) : (
              <>
                <Feather
                  name="camera-off"
                  size={42}
                  color="#FFFFFF"
                />

                <Text style={styles.permissionTitle}>
                  {t("cameraPermissionTitle")}
                </Text>

                <Text style={styles.permissionDescription}>
                  {t("cameraPermissionMessage")}
                </Text>

                <Pressable
                  style={styles.permissionButton}
                  onPress={requestPermission}
                >
                  <Text style={styles.permissionButtonText}>
                    {t("allowCamera")}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        )}

        {/* HEADER TRANSPARAN - MENGIKUTI RILO HEADER */}
        <View
          style={[
            styles.topHeader,
            {
              height: 66 + insets.top,
              paddingTop: insets.top,
              paddingHorizontal: horizontalPadding,
            },
          ]}
        >
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Feather
                name="feather"
                size={21}
                color="#174F3B"
              />
            </View>

            <View>
              <Text style={styles.brandName}>
                RILO
              </Text>

              <Text style={styles.brandDescription}>
                SMART WASTE IDENTIFICATION
              </Text>
            </View>
          </View>

          {/* FLASH MENGGANTIKAN TOMBOL PROFIL */}
          <Pressable
            style={[
              styles.flashButton,
              flashEnabled && styles.flashActive,
            ]}
            onPress={toggleFlash}
            disabled={!!imageUri || !permission?.granted}
            accessibilityRole="button"
            accessibilityLabel={t("flash")}
          >
            <Feather
              name={flashEnabled ? "zap" : "zap-off"}
              size={20}
              color="#FFFFFF"
            />
          </Pressable>
        </View>

        {/* BINGKAI PEMINDAIAN */}
        {!imageUri && permission?.granted && (
          <>
            <View
              pointerEvents="none"
              style={styles.scanArea}
            >
              <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />

                <View style={styles.scanCenter}>
                  <Feather
                    name="crosshair"
                    size={30}
                    color="rgba(255,255,255,0.85)"
                  />
                </View>
              </View>

              <View style={styles.scanInstruction}>
                <Text style={styles.scanInstructionText}>
                  {t("positionWaste")}
                </Text>
              </View>
            </View>

            {!cameraReady && (
              <View style={styles.cameraLoading}>
                <ActivityIndicator
                  size="large"
                  color="#FFFFFF"
                />
                <Text style={styles.loadingText}>
                  {t("cameraStarting")}
                </Text>
              </View>
            )}
          </>
        )}

        {/* LABEL FOTO TERPILIH */}
        {imageUri && (
          <View style={styles.previewTopLabel}>
            <View style={styles.previewLabelPill}>
              <Feather
                name="check-circle"
                size={14}
                color="#D8EEAE"
              />
              <Text style={styles.previewLabelText}>
                {t("photoReady")}
              </Text>
            </View>
          </View>
        )}

        {/* KONTROL BAWAH TANPA LAPISAN GELAP */}
        <View style={styles.bottomControls}>
          {!imageUri ? (
            <>
              <View style={styles.captureRow}>
                {/* GALERI */}
                <Pressable
                  style={styles.galleryControl}
                  onPress={openGallery}
                  disabled={isUploading}
                >
                  <Feather
                    name="image"
                    size={23}
                    color="#FFFFFF"
                  />
                  <Text style={styles.controlLabel}>
                    {t("gallery")}
                  </Text>
                </Pressable>

                {/* SHUTTER */}
                <Pressable
                  style={[
                    styles.captureButton,
                    (!cameraReady ||
                      isTakingPhoto ||
                      cameraUnavailable) &&
                      styles.captureButtonDisabled,
                  ]}
                  onPress={takePhoto}
                  disabled={
                    !cameraReady ||
                    isTakingPhoto ||
                    cameraUnavailable ||
                    isUploading
                  }
                >
                  {isTakingPhoto ? (
                    <ActivityIndicator
                      color="#174F3B"
                      size="small"
                    />
                  ) : (
                    <View style={styles.captureInner} />
                  )}
                </Pressable>

                {/* PHOTO TIPS */}
                <Pressable
                  style={styles.tipsControl}
                  onPress={() => setShowTips(true)}
                >
                  <Feather
                    name="help-circle"
                    size={23}
                    color="#FFFFFF"
                  />
                  <Text style={styles.controlLabel}>
                    {t("photoTips")}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.selectedPhotoActions}>
              <View style={styles.selectedPhotoInfo}>
                <Feather
                  name="image"
                  size={16}
                  color="#D8EEAE"
                />
                <Text style={styles.selectedPhotoText}>
                  {t("selectedPhoto")}
                </Text>
              </View>

              <Pressable
                style={styles.identifyButton}
                onPress={uploadImage}
                disabled={isUploading || !!uploadedImagePath}
              >
                {isUploading ? (
                  <ActivityIndicator
                    size="small"
                    color="#174F3B"
                  />
                ) : (
                  <Feather
                    name="search"
                    size={19}
                    color="#174F3B"
                  />
                )}

                <Text style={styles.identifyButtonText}>
                  {isUploading
                    ? t("analyzing")
                    : t("identifyWaste")}
                </Text>
              </Pressable>

              <Pressable
                style={styles.retakeButton}
                onPress={resetImage}
                disabled={isUploading}
              >
                <Feather
                  name="refresh-ccw"
                  size={17}
                  color="#FFFFFF"
                />
                <Text style={styles.retakeText}>
                  {t("retakePhoto")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* POPUP PHOTO TIPS */}
      <Modal
        visible={showTips}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowTips(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowTips(false)}
          />

          <View
            style={[
              styles.tipsModal,
              {
                backgroundColor: pageColors.surface,
                borderColor: pageColors.border,
                marginBottom: Math.max(insets.bottom, 10),
              },
            ]}
          >
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.modalHeading}>
                <View style={styles.modalIcon}>
                  <Feather
                    name="camera"
                    size={20}
                    color="#236B4A"
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.modalTitle,
                      { color: pageColors.text },
                    ]}
                  >
                    {t("photoTips")}
                  </Text>

                  <Text
                    style={[
                      styles.modalSubtitle,
                      { color: pageColors.secondary },
                    ]}
                  >
                    {t("photoTipsSubtitle")}
                  </Text>
                </View>
              </View>

              <Pressable
                style={[
                  styles.modalClose,
                  {
                    backgroundColor: pageColors.surfaceSecondary,
                  },
                ]}
                onPress={() => setShowTips(false)}
              >
                <Feather
                  name="x"
                  size={19}
                  color={pageColors.text}
                />
              </Pressable>
            </View>

            <View style={styles.tipsList}>
              {[
                { icon: "target", text: t("photoTip1") },
                { icon: "sun", text: t("photoTip2") },
                { icon: "maximize", text: t("photoTip3") },
                { icon: "layers", text: t("photoTip4") },
              ].map((item, index) => (
                <View key={index} style={styles.tipItem}>
                  <View style={styles.tipIcon}>
                    <Feather
                      name={item.icon as any}
                      size={17}
                      color="#236B4A"
                    />
                  </View>

                  <Text
                    style={[
                      styles.tipText,
                      { color: pageColors.text },
                    ]}
                  >
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>

            <Pressable
              style={styles.modalDoneButton}
              onPress={() => setShowTips(false)}
            >
              <Text style={styles.modalDoneText}>
                {t("understood")}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111A15",
    overflow: "hidden",
  },

  cameraArea: {
    flex: 1,
    backgroundColor: "#111A15",
    overflow: "hidden",
  },

  // HEADER: ukuran dan jarak mengikuti RiloHeader.
  topHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "transparent",
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  brandMark: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: "#D8EEAE",
    alignItems: "center",
    justifyContent: "center",
  },

  brandName: {
    fontSize: 23,
    fontWeight: "800",
    lineHeight: 28,
    letterSpacing: -1,
    color: "#FFFFFF",
  },

  brandDescription: {
    fontSize: 8,
    letterSpacing: 0.5,
    color: "#E0E9DF",
  },

  flashButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.30)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },

  flashActive: {
    backgroundColor: "#236B4A",
    borderColor: "#D8EEAE",
  },

  // BINGKAI PEMINDAIAN.
  scanArea: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 25,
  },

  scanFrame: {
    width: "76%",
    height: "42%",
    maxWidth: 340,
    maxHeight: 330,
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
  },

  corner: {
    position: "absolute",
    width: 34,
    height: 34,
    borderColor: "#D8EEAE",
  },

  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 11,
  },

  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 11,
  },

  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 11,
  },

  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 11,
  },

  scanCenter: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },

  scanInstruction: {
    marginTop: 22,
    paddingHorizontal: 17,
    paddingVertical: 9,
  },

  scanInstructionText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#FFFFFF",
    textAlign: "center",
  },

  // LOADING KAMERA.
  cameraLoading: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.20)",
    gap: 12,
  },

  loadingText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "500",
  },

  // PERMISSION KAMERA.
  permissionScreen: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 35,
    gap: 13,
    backgroundColor: "#18251E",
  },

  permissionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },

  permissionDescription: {
    color: "#DCE7DF",
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
  },

  permissionButton: {
    marginTop: 7,
    paddingHorizontal: 23,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#D8EEAE",
  },

  permissionButtonText: {
    color: "#174F3B",
    fontSize: 12,
    fontWeight: "700",
  },

  // LABEL FOTO TERPILIH.
  previewTopLabel: {
    position: "absolute",
    top: 110,
    alignSelf: "center",
  },

  previewLabelPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(23,79,59,0.88)",
    borderRadius: 25,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },

  previewLabelText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },

  // KONTROL BAWAH: TANPA BACKGROUND GELAP.
  bottomControls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 55,
    paddingBottom: 20,
    paddingHorizontal: 22,
    backgroundColor: "transparent",
  },

  bottomHint: {
    textAlign: "center",
    color: "#F1F5F0",
    fontSize: 11,
    marginBottom: 23,
  },

  captureRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  galleryControl: {
    width: 65,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },

  tipsControl: {
    width: 65,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },

  controlLabel: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },

  captureButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#FFFFFF",
    borderWidth: 5,
    borderColor: "rgba(255,255,255,0.48)",
    alignItems: "center",
    justifyContent: "center",
  },

  captureButtonDisabled: {
    opacity: 0.55,
  },

  captureInner: {
    width: 59,
    height: 59,
    borderRadius: 30,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#236B4A",
  },

  // KONTROL FOTO TERPILIH.
  selectedPhotoActions: {
    gap: 13,
  },

  selectedPhotoInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginBottom: 2,
  },

  selectedPhotoText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },

  identifyButton: {
    minHeight: 51,
    borderRadius: 15,
    backgroundColor: "#D8EEAE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  identifyButtonText: {
    color: "#174F3B",
    fontSize: 13,
    fontWeight: "800",
  },

  retakeButton: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: 5,
  },

  retakeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },

  // MODAL PHOTO TIPS.
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.62)",
    justifyContent: "flex-end",
    paddingHorizontal: 14,
    paddingTop: 30,
  },

  tipsModal: {
    borderRadius: 25,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },

  modalHandle: {
    width: 38,
    height: 4,
    borderRadius: 4,
    backgroundColor: "#AAB8AE",
    alignSelf: "center",
    marginBottom: 20,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 21,
  },

  modalHeading: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  modalIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#E9F3EC",
    alignItems: "center",
    justifyContent: "center",
  },

  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
  },

  modalSubtitle: {
    fontSize: 11,
    marginTop: 4,
  },

  modalClose: {
    width: 35,
    height: 35,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },

  tipsList: {
    gap: 15,
    marginBottom: 22,
  },

  tipItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  tipIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: "#E9F3EC",
    alignItems: "center",
    justifyContent: "center",
  },

  tipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },

  modalDoneButton: {
    backgroundColor: "#236B4A",
    paddingVertical: 14,
    borderRadius: 13,
    alignItems: "center",
  },

  modalDoneText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
