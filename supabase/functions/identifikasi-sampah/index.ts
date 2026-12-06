import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "npm:@supabase/server@1";

type SupabaseContext = {
  userClaims?: {
    id?: string;
  };
  supabase: any;
};

type WasteCategory = "Organik" | "Daur Ulang" | "Residu" | "B3/Khusus";

interface LanguageResult {
  object_name: string;
  material_type: string;
  material_characteristics: string[];
  management_guide: string[];
  tips: string[];
}

interface IdentificationResult {
  category: WasteCategory;
  is_uncertain: boolean;
  translations: {
    id: LanguageResult;
    en: LanguageResult;
  };
}

class UpstreamApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "UpstreamApiError";
    this.status = status;
  }
}

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "qwen/qwen3.8-27b";
const BUCKET_NAME = "foto-sampah";

// ==========================================
// 1. PROMPT AI — DUA BAHASA SEKALIGUS
// ==========================================

function createPrompt(): string {
  return `
Kamu adalah sistem identifikasi dan edukasi pengelolaan sampah
untuk aplikasi RILO.

Analisis gambar yang diberikan. Hasilkan identifikasi dan panduan
pengelolaan sampah dalam DUA BAHASA sekaligus:
1. Bahasa Indonesia dengan kode "id".
2. Bahasa Inggris dengan kode "en".

Kedua versi harus menjelaskan objek dan hasil analisis yang SAMA.
Jangan membuat hasil identifikasi yang berbeda antara kedua bahasa.

INFORMASI YANG WAJIB DIHASILKAN:

1. object_name
Nama objek utama yang terlihat. Gunakan nama spesifik dan mudah dipahami.

2. material_type
Jenis material penyusun objek. Jika terdiri dari beberapa material,
sebutkan material utama dan komponen lainnya jika dapat dikenali.

ATURAN KHUSUS IDENTIFIKASI:
- Sticky note atau kertas catatan tempel umumnya terbuat dari kertas
  dengan lapisan perekat pada salah satu sisinya.
- Jangan mengidentifikasi sticky note sebagai stiker plastik
  hanya karena memiliki perekat.
- Stiker dapat terbuat dari kertas atau bahan plastik seperti vinil.
- Bedakan kertas catatan tempel, label kertas, dan stiker plastik.
- Jika material tidak terlihat jelas, jangan menebaknya.
- Jangan menyatakan benda berbahan plastik hanya karena permukaannya mengilap.

3. category

Pilih SATU kategori dengan nilai persis berikut:
- "Organik": sisa makanan, daun, kulit buah, dan bahan organik.
- "Daur Ulang": kertas, kardus, plastik, kaca, dan logam yang dapat didaur ulang.
- "Residu": sampah yang sulit didaur ulang.
- "B3/Khusus": baterai, lampu, limbah elektronik, bahan kimia,
  dan sampah berbahaya lainnya.

PENTING:
- category selalu menggunakan bahasa Indonesia.
- Jangan menerjemahkan nilai kategori.
- Perangkat elektronik, baterai, dan benda dengan komponen berbahaya
  perlu dipertimbangkan sebagai B3/Khusus.
- Jangan menganggap semua plastik atau logam otomatis dapat didaur ulang.
- Pertimbangkan kondisi material dan penerimaan fasilitas daur ulang.

4. is_uncertain
Gunakan true jika objek atau material tidak dapat dikenali dengan cukup yakin.
Gunakan false jika objek dapat dikenali dengan baik.

5. material_characteristics
Berikan 2 sampai 4 poin karakteristik material.
Jelaskan sifat atau komponen objek yang relevan dengan pengelolaannya.
Jangan mengarang komponen yang tidak dapat dipastikan dari gambar.

6. management_guide
Berikan 3 sampai 5 langkah pengelolaan yang konkret dan spesifik.

Contoh referensi:
- Mouse komputer: pisahkan sebagai limbah elektronik dan salurkan
  ke fasilitas pengumpulan e-waste yang sesuai.
- Botol plastik: kosongkan isinya, bilas, keringkan, dan pisahkan
  untuk pengumpulan daur ulang.
- Kulit pisang: pisahkan dari sampah anorganik dan dapat dimanfaatkan
  sebagai bahan kompos.
- Baterai: jangan dibakar atau dibongkar. Kumpulkan secara terpisah.
- Sticky note: lepaskan bagian perekat jika memungkinkan dan periksa
  penerimaan kertas berperekat di fasilitas daur ulang setempat.

Jangan menyalin panduan yang sama untuk objek berbeda.

7. tips
Berikan 1 sampai 3 tips singkat yang relevan dengan objek.

ATURAN BAHASA:
- translations.id harus seluruhnya menggunakan Bahasa Indonesia.
- translations.en harus seluruhnya menggunakan Bahasa Inggris.
- Terjemahkan makna secara alami, bukan sekadar menerjemahkan kata demi kata.
- Jangan mencampur bahasa dalam satu versi.
- Nama properti JSON harus tetap sama.
- Kedua versi harus memiliki jumlah poin yang sama dan informasi yang setara.

ATURAN KEAMANAN:
- Jangan memberikan panduan yang tidak relevan dengan objek.
- Jangan mengarang tempat pengumpulan atau fasilitas tertentu.
- Jangan menyarankan pembongkaran perangkat berbahaya.
- Jangan menyimpulkan bahan yang tidak terlihat atau tidak dapat dikenali.
- Jangan menganggap semua kertas atau plastik pasti diterima fasilitas daur ulang.
- Jika objek tidak dikenali, gunakan category "Residu" dan is_uncertain true.
- Jika objek tidak dikenali, berikan panduan aman untuk memisahkan objek
  sementara sampai dapat diperiksa lebih lanjut.

FORMAT RESPONS:
Berikan HANYA JSON valid tanpa Markdown atau penjelasan tambahan.

Struktur wajib:

{
  "category": "Daur Ulang",
  "is_uncertain": false,
  "translations": {
    "id": {
      "object_name": "Botol Plastik",
      "material_type": "Plastik PET",
      "material_characteristics": [
        "Karakteristik pertama",
        "Karakteristik kedua"
      ],
      "management_guide": [
        "Langkah pertama.",
        "Langkah kedua.",
        "Langkah ketiga."
      ],
      "tips": [
        "Tips pertama."
      ]
    },
    "en": {
      "object_name": "Plastic Bottle",
      "material_type": "PET Plastic",
      "material_characteristics": [
        "First characteristic",
        "Second characteristic"
      ],
      "management_guide": [
        "First step.",
        "Second step.",
        "Third step."
      ],
      "tips": [
        "First tip."
      ]
    }
  }
}
`;
}

// ==========================================
// 2. KONVERSI FOTO KE BASE64
// ==========================================

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }

  return btoa(binary);
}

// ==========================================
// 3. VALIDASI HASIL AI
// ==========================================

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (item) => typeof item === "string" && item.trim().length > 0,
    )
  );
}

function validateLanguageResult(value: any, language: string): LanguageResult {
  if (!value || typeof value !== "object") {
    throw new Error(`Hasil terjemahan ${language} tidak valid.`);
  }

  if (
    typeof value.object_name !== "string" ||
    !value.object_name.trim()
  ) {
    throw new Error(`Nama objek ${language} tidak valid.`);
  }

  if (
    typeof value.material_type !== "string" ||
    !value.material_type.trim()
  ) {
    throw new Error(`Jenis material ${language} tidak valid.`);
  }

  if (!isStringArray(value.material_characteristics)) {
    throw new Error(`Karakteristik material ${language} tidak valid.`);
  }

  if (
    value.material_characteristics.length < 2 ||
    value.material_characteristics.length > 4
  ) {
    throw new Error(`Jumlah karakteristik ${language} harus 2 sampai 4.`);
  }

  if (!isStringArray(value.management_guide)) {
    throw new Error(`Panduan pengelolaan ${language} tidak valid.`);
  }

  if (
    value.management_guide.length < 3 ||
    value.management_guide.length > 5
  ) {
    throw new Error(`Jumlah panduan ${language} harus 3 sampai 5.`);
  }

  if (!isStringArray(value.tips)) {
    throw new Error(`Tips ${language} tidak valid.`);
  }

  if (value.tips.length < 1 || value.tips.length > 3) {
    throw new Error(`Jumlah tips ${language} harus 1 sampai 3.`);
  }

  return {
    object_name: value.object_name.trim(),
    material_type: value.material_type.trim(),
    material_characteristics: value.material_characteristics.map(
      (item: string) => item.trim(),
    ),
    management_guide: value.management_guide.map(
      (item: string) => item.trim(),
    ),
    tips: value.tips.map((item: string) => item.trim()),
  };
}

function extractJson(text: string): IdentificationResult {
  let parsed: any;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Hasil identifikasi AI bukan JSON valid.");
  }

  const validCategories: WasteCategory[] = [
    "Organik",
    "Daur Ulang",
    "Residu",
    "B3/Khusus",
  ];

  if (!validCategories.includes(parsed.category)) {
    throw new Error("Kategori sampah tidak valid.");
  }

  if (typeof parsed.is_uncertain !== "boolean") {
    throw new Error("Status kepastian identifikasi tidak valid.");
  }

  if (!parsed.translations) {
    throw new Error("Data terjemahan tidak ditemukan.");
  }

  const id = validateLanguageResult(parsed.translations.id, "Indonesia");
  const en = validateLanguageResult(parsed.translations.en, "Inggris");

  return {
    category: parsed.category,
    is_uncertain: parsed.is_uncertain,
    translations: { id, en },
  };
}

// ==========================================
// 4. MENGHUBUNGI GROQ AI
// ==========================================

async function callGroq(
  apiKey: string,
  imageBase64: string,
  mimeType: string,
): Promise<any> {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    console.log(`GROQ: percobaan ${attempt} dari ${maxAttempts}`);

    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: createPrompt(),
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
        response_format: {
          type: "json_object",
        },
        temperature: 0.2,
        max_completion_tokens: 2400,
        stream: false,
      }),
    });

    const responseText = await response.text();

    if (response.ok) {
      try {
        return JSON.parse(responseText);
      } catch {
        throw new Error("Respons Groq bukan JSON yang valid.");
      }
    }

    console.error("GROQ API STATUS:", response.status);
    console.error("GROQ API RESPONSE:", responseText);

    const retryableStatuses = [500, 502, 503, 504];
    const retryAfter = Number(response.headers.get("retry-after") || 0);

    const canRetry =
      retryableStatuses.includes(response.status) ||
      (response.status === 429 && retryAfter > 0);

    if (!canRetry || attempt === maxAttempts) {
      throw new UpstreamApiError(response.status, responseText);
    }

    const delayMs =
      response.status === 429
        ? Math.min(retryAfter * 1000, 10000)
        : attempt * 2000;

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  throw new Error("Groq gagal memberikan respons.");
}

// ==========================================
// 5. SUPABASE EDGE FUNCTION
// ==========================================

export default {
  fetch: withSupabase(
    { auth: "user" },
    async (req: Request, ctx: SupabaseContext) => {
      let stage = "Memulai fungsi";

      try {
        if (req.method !== "POST") {
          return Response.json(
            {
              success: false,
              message: "Metode tidak diizinkan.",
            },
            { status: 405 },
          );
        }

        // Autentikasi pengguna
        stage = "Memeriksa autentikasi";

        const userId = ctx.userClaims?.id;

        if (!userId) {
          throw new Error("Identitas pengguna tidak ditemukan.");
        }

        // Data permintaan
        stage = "Memeriksa data permintaan";

        const body = await req.json();
        const imagePath = body?.image_path;

        if (
          typeof imagePath !== "string" ||
          !imagePath.startsWith(`${userId}/`)
        ) {
          return Response.json(
            {
              success: false,
              message: "Lokasi foto tidak valid.",
            },
            { status: 400 },
          );
        }

        // API Key Groq
        stage = "Memeriksa konfigurasi Groq";

        const apiKey = Deno.env.get("GROQ_API_KEY");

        if (!apiKey) {
          throw new Error("Secret GROQ_API_KEY tidak ditemukan.");
        }

        // Mengunduh foto
        stage = "Mengunduh foto dari Storage";

        const { data: imageFile, error: downloadError } =
          await ctx.supabase.storage
            .from(BUCKET_NAME)
            .download(imagePath);

        if (downloadError) {
          throw new Error(
            `Gagal mengambil foto dari Storage: ${downloadError.message}`,
          );
        }

        if (!imageFile) {
          throw new Error("Foto tidak ditemukan di Storage.");
        }

        if (imageFile.size > 5 * 1024 * 1024) {
          throw new Error("Ukuran foto melebihi batas 5 MB.");
        }

        // Format foto
        stage = "Memeriksa format foto";

        const extension = imagePath.split(".").pop()?.toLowerCase();

        const mimeType =
          extension === "png"
            ? "image/png"
            : extension === "webp"
              ? "image/webp"
              : extension === "jpg" || extension === "jpeg"
                ? "image/jpeg"
                : null;

        if (!mimeType) {
          throw new Error("Format foto tidak didukung.");
        }

        // Konversi foto
        stage = "Mengonversi foto";

        const imageBytes = new Uint8Array(
          await imageFile.arrayBuffer(),
        );

        const imageBase64 = toBase64(imageBytes);

        // Analisis AI dalam dua bahasa
        stage = "Mengirim foto ke Groq";

        const groqData = await callGroq(
          apiKey,
          imageBase64,
          mimeType,
        );

        const generatedText = groqData.choices?.[0]?.message?.content;

        if (
          typeof generatedText !== "string" ||
          !generatedText.trim()
        ) {
          throw new Error("Groq tidak memberikan hasil identifikasi.");
        }

        // Validasi hasil AI
        stage = "Memvalidasi hasil identifikasi";

        const identification = extractJson(generatedText);

        const indonesia = identification.translations.id;

        console.log("IDENTIFIKASI: analisis berhasil");
        console.log("IDENTIFIKASI: objek:", indonesia.object_name);
        console.log("IDENTIFIKASI: kategori:", identification.category);

        // Simpan kedua bahasa ke satu baris database.
        // Kolom lama tetap diisi dengan Bahasa Indonesia
        // agar kompatibel dengan data dan fitur sebelumnya.
        stage = "Menyimpan hasil ke database";

        const { data: savedData, error: insertError } =
          await ctx.supabase
            .from("riwayat_identifikasi")
            .insert({
              user_id: userId,

              object_name: indonesia.object_name,
              material_type: indonesia.material_type,
              category: identification.category,
              is_uncertain: identification.is_uncertain,

              material_characteristics:
                indonesia.material_characteristics,

              management_guide:
                indonesia.management_guide,

              tips: indonesia.tips,

              translations: identification.translations,

              image_path: imagePath,
            })
            .select()
            .single();

        if (insertError) {
          console.error("DATABASE ERROR:", insertError.message);

          throw new Error(
            `Gagal menyimpan hasil ke database: ${insertError.message}`,
          );
        }

        console.log("IDENTIFIKASI: kedua bahasa berhasil disimpan");

        return Response.json({
          success: true,
          message: "Identifikasi sampah berhasil.",
          data: savedData,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);

        console.error("IDENTIFIKASI GAGAL PADA TAHAP:", stage);
        console.error("DETAIL ERROR:", message);

        const status =
          error instanceof UpstreamApiError ? 502 : 500;

        return Response.json(
          {
            success: false,
            stage,
            message,
          },
          { status },
        );
      }
    },
  ),
};
