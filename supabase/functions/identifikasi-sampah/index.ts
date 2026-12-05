import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "npm:@supabase/server@1";

// Tipe konteks Supabase Edge Function
type SupabaseContext = {
  userClaims?: {
    id?: string;
  };
  supabase: any;
};

// ==========================================
// 1. KONFIGURASI
// ==========================================

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "qwen/qwen3.8-27b";
const BUCKET_NAME = "foto-sampah";

type WasteCategory = "Organik" | "Daur Ulang" | "Residu" | "B3/Khusus";

interface IdentificationResult {
  object_name: string;
  material_type: string;
  category: WasteCategory;
  is_uncertain: boolean;
  material_characteristics: string[];
  management_guide: string[];
  tips: string[];
}

class UpstreamApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "UpstreamApiError";
    this.status = status;
  }
}

// ==========================================
// 2. PROMPT IDENTIFIKASI AI
// ==========================================

const PROMPT = `
Kamu adalah sistem identifikasi dan edukasi pengelolaan sampah
untuk aplikasi RILO.

Tugasmu adalah menganalisis gambar yang diberikan dan menghasilkan
informasi identifikasi serta panduan pengelolaan yang spesifik
berdasarkan objek yang terlihat.

Jangan memberikan panduan umum yang sama untuk semua objek.
Setiap panduan harus disesuaikan dengan jenis objek, material,
dan karakteristik sampah yang berhasil diidentifikasi.

HASIL ANALISIS YANG WAJIB DIHASILKAN:

1. object_name
Nama objek utama yang terlihat pada gambar.
Gunakan nama yang spesifik dan mudah dipahami.

2. material_type
Jenis material penyusun objek.
Jika terdiri dari beberapa material, sebutkan material utama
dan komponen lainnya jika dapat dikenali dari gambar.

ATURAN KHUSUS IDENTIFIKASI:
- Sticky note atau kertas catatan tempel umumnya terbuat dari
  kertas dengan lapisan perekat pada salah satu sisinya.
- Jangan mengidentifikasi sticky note sebagai stiker plastik
  hanya karena memiliki perekat.
- Stiker dapat terbuat dari kertas atau bahan plastik seperti vinil.
- Bedakan kertas catatan tempel, label kertas, dan stiker plastik
  berdasarkan bentuk serta karakteristik yang terlihat.
- Jika material tidak terlihat jelas, jangan menebaknya.
- Jangan menyatakan suatu benda berbahan plastik hanya karena
  permukaannya terlihat mengilap.

3. category
Tentukan satu kategori pemilahan:
- Organik: sisa makanan, daun, kulit buah, dan bahan organik.
- Daur Ulang: kertas, kardus, plastik, kaca, dan logam
  yang dapat didaur ulang.
- Residu: sampah yang sulit didaur ulang.
- B3/Khusus: baterai, lampu, limbah elektronik, bahan kimia,
  dan sampah berbahaya lainnya.

Untuk perangkat elektronik, baterai, dan benda yang mengandung
komponen berbahaya, pertimbangkan kategori B3/Khusus.

Jangan menganggap semua plastik atau logam otomatis dapat didaur ulang.
Pertimbangkan kondisi material dan kemungkinan penerimaan fasilitas
daur ulang.

4. is_uncertain
Gunakan true jika objek atau material tidak dapat dikenali
dengan cukup yakin.
Gunakan false jika objek dapat dikenali dengan baik.

5. material_characteristics
Berikan 2 sampai 4 poin karakteristik material objek.
Poin harus menjelaskan sifat atau komponen objek yang relevan
terhadap pengelolaannya.
Jangan mengarang komponen yang tidak dapat dipastikan dari gambar.

6. management_guide
Berikan 3 sampai 5 langkah pengelolaan yang konkret dan spesifik
terhadap objek yang diidentifikasi.

Contoh:
- Mouse komputer: pisahkan sebagai limbah elektronik,
  jangan dibuang ke sampah biasa, dan salurkan ke fasilitas
  pengumpulan e-waste yang sesuai.
- Botol plastik: kosongkan isinya, bilas, keringkan,
  dan pisahkan untuk pengumpulan daur ulang.
- Kulit pisang: pisahkan dari sampah anorganik dan dapat
  dimanfaatkan sebagai bahan kompos.
- Baterai: jangan dibakar, jangan dibongkar, dan kumpulkan
  secara terpisah untuk disalurkan ke fasilitas pengelolaan
  baterai bekas.
- Sticky note: pisahkan dari sampah organik, lepaskan bagian
  perekat jika memungkinkan tanpa merusak kertas, dan periksa
  penerimaan kertas berperekat di fasilitas daur ulang setempat.

Contoh di atas hanya referensi.
Jangan menyalin panduan yang sama untuk objek berbeda.

7. tips
Berikan 1 sampai 3 tips singkat yang relevan dengan objek.
Tips harus membantu pengguna melakukan pemilahan atau
penanganan sampah dengan lebih tepat.

ATURAN PENTING:
- Semua poin harus menggunakan bahasa Indonesia yang jelas.
- Setiap langkah harus berupa satu instruksi yang berdiri sendiri.
- Jangan menggabungkan seluruh panduan menjadi satu paragraf.
- Jangan memberikan informasi pengelolaan yang tidak relevan
  dengan objek.
- Jangan mengarang tempat pengumpulan atau fasilitas tertentu.
- Jangan menyarankan pembongkaran perangkat berbahaya.
- Jangan menyimpulkan bahan yang tidak terlihat atau tidak
  dapat dikenali dengan yakin.
- Jangan menganggap seluruh kertas atau plastik pasti diterima
  oleh fasilitas daur ulang.
- Jika objek tidak dikenali, jangan membuat panduan spesifik
  yang berisiko salah. Berikan panduan aman untuk memisahkan
  objek sementara sampai dapat diperiksa lebih lanjut.
- Jika objek tidak dikenali, gunakan:
  object_name: "Objek tidak dikenali"
  material_type: "Tidak dapat dipastikan"
  category: "Residu"
  is_uncertain: true
  Tetap berikan karakteristik, panduan, dan tips yang aman
  sesuai keterbatasan informasi.

FORMAT RESPONS:
Berikan HANYA JSON valid.
Jangan menggunakan Markdown atau penjelasan di luar JSON.

Struktur JSON wajib:

{
  "object_name": "nama objek",
  "material_type": "jenis material",
  "category": "B3/Khusus",
  "is_uncertain": false,
  "material_characteristics": [
    "Karakteristik pertama",
    "Karakteristik kedua"
  ],
  "management_guide": [
    "Langkah pengelolaan pertama.",
    "Langkah pengelolaan kedua.",
    "Langkah pengelolaan ketiga."
  ],
  "tips": [
    "Tips pertama.",
    "Tips kedua."
  ]
}
`;

// ==========================================
// 3. KONVERSI FOTO KE BASE64
// ==========================================

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

// ==========================================
// 4. VALIDASI HASIL JSON AI
// ==========================================

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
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

  if (typeof parsed.object_name !== "string" || !parsed.object_name.trim()) {
    throw new Error("Nama objek tidak valid.");
  }

  if (
    typeof parsed.material_type !== "string" ||
    !parsed.material_type.trim()
  ) {
    throw new Error("Jenis material tidak valid.");
  }

  if (!validCategories.includes(parsed.category)) {
    throw new Error("Kategori sampah tidak valid.");
  }

  if (typeof parsed.is_uncertain !== "boolean") {
    throw new Error("Status kepastian identifikasi tidak valid.");
  }

  if (!isStringArray(parsed.material_characteristics)) {
    throw new Error("Karakteristik material tidak valid atau kosong.");
  }

  if (!isStringArray(parsed.management_guide)) {
    throw new Error("Panduan pengelolaan tidak valid atau kosong.");
  }

  if (!isStringArray(parsed.tips)) {
    throw new Error("Tips pengelolaan tidak valid atau kosong.");
  }

  if (
    parsed.material_characteristics.length < 2 ||
    parsed.material_characteristics.length > 4
  ) {
    throw new Error("Jumlah karakteristik material harus 2 sampai 4.");
  }

  if (
    parsed.management_guide.length < 3 ||
    parsed.management_guide.length > 5
  ) {
    throw new Error("Jumlah panduan pengelolaan harus 3 sampai 5.");
  }

  if (parsed.tips.length < 1 || parsed.tips.length > 3) {
    throw new Error("Jumlah tips harus 1 sampai 3.");
  }

  return {
    object_name: parsed.object_name.trim(),
    material_type: parsed.material_type.trim(),
    category: parsed.category,
    is_uncertain: parsed.is_uncertain,
    material_characteristics: parsed.material_characteristics.map(
      (item: string) => item.trim(),
    ),
    management_guide: parsed.management_guide.map((item: string) =>
      item.trim(),
    ),
    tips: parsed.tips.map((item: string) => item.trim()),
  };
}

// ==========================================
// 5. MENGHUBUNGI GROQ AI
// ==========================================

async function callGroq(
  apiKey: string,
  imageBase64: string,
  mimeType: string,
): Promise<any> {
  const maxAttempts = 3;
  let lastError = "";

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
                text: PROMPT,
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
        max_completion_tokens: 1200,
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

    lastError = responseText;

    console.error("GROQ API STATUS:", response.status);
    console.error("GROQ API RESPONSE:", responseText);

    const retryableStatuses = [500, 502, 503, 504];

    const retryAfterHeader = response.headers.get("retry-after");
    const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : 0;

    const canRetry =
      retryableStatuses.includes(response.status) ||
      (response.status === 429 && retryAfterSeconds > 0);

    if (!canRetry || attempt === maxAttempts) {
      throw new UpstreamApiError(response.status, responseText);
    }

    const delayMs =
      response.status === 429
        ? Math.min(retryAfterSeconds * 1000, 10000)
        : attempt * 2000;

    console.log(`GROQ: menunggu ${delayMs} ms sebelum mencoba kembali`);

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  throw new Error(`Groq gagal memberikan respons: ${lastError}`);
}

// ==========================================
// 6. SUPABASE EDGE FUNCTION
// ==========================================

export default {
  fetch: withSupabase(
    { auth: "user" },
    async (req: Request, ctx: SupabaseContext) => {
      let stage = "Memulai fungsi";

      try {
        console.log("IDENTIFIKASI: request diterima");

        // Memeriksa metode request.
        if (req.method !== "POST") {
          return Response.json(
            {
              success: false,
              message: "Metode tidak diizinkan.",
            },
            { status: 405 },
          );
        }

        // Memeriksa autentikasi pengguna.
        stage = "Memeriksa autentikasi";

        const userId = ctx.userClaims?.id;

        if (!userId) {
          throw new Error("Identitas pengguna tidak ditemukan.");
        }

        console.log("IDENTIFIKASI: autentikasi berhasil");

        // Memeriksa lokasi foto.
        stage = "Memeriksa lokasi foto";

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

        // Memeriksa API Key Groq.
        stage = "Memeriksa konfigurasi Groq";

        const apiKey = Deno.env.get("GROQ_API_KEY");

        if (!apiKey) {
          throw new Error("Secret GROQ_API_KEY tidak ditemukan.");
        }

        console.log("IDENTIFIKASI: konfigurasi Groq tersedia");

        // Mengunduh foto dari Storage.
        stage = "Mengunduh foto dari Storage";

        const { data: imageFile, error: downloadError } =
          await ctx.supabase.storage.from(BUCKET_NAME).download(imagePath);

        if (downloadError) {
          console.error("STORAGE ERROR:", downloadError.message);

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

        console.log("IDENTIFIKASI: foto berhasil diunduh");

        // Memeriksa format foto.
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

        // Mengubah foto menjadi Base64.
        stage = "Mengonversi foto";

        const imageBytes = new Uint8Array(await imageFile.arrayBuffer());

        const imageBase64 = toBase64(imageBytes);

        // Mengirim foto ke Groq.
        stage = "Mengirim foto ke Groq";

        console.log("IDENTIFIKASI: mengirim permintaan ke Groq");

        const groqData = await callGroq(apiKey, imageBase64, mimeType);

        const generatedText = groqData.choices?.[0]?.message?.content;

        if (typeof generatedText !== "string" || !generatedText.trim()) {
          console.error("GROQ RESPONSE:", JSON.stringify(groqData));

          throw new Error("Groq tidak memberikan hasil identifikasi.");
        }

        // Memvalidasi hasil AI.
        stage = "Memvalidasi hasil identifikasi";

        const identification = extractJson(generatedText);

        console.log("IDENTIFIKASI: analisis Groq berhasil");

        console.log("IDENTIFIKASI: objek:", identification.object_name);

        console.log("IDENTIFIKASI: kategori:", identification.category);

        // Menyimpan hasil lengkap ke database.
        stage = "Menyimpan hasil ke database";

        const { data: savedData, error: insertError } = await ctx.supabase
          .from("riwayat_identifikasi")
          .insert({
            user_id: userId,
            object_name: identification.object_name,
            material_type: identification.material_type,
            category: identification.category,
            is_uncertain: identification.is_uncertain,
            material_characteristics: identification.material_characteristics,
            management_guide: identification.management_guide,
            tips: identification.tips,
            image_path: imagePath,
          })
          .select()
          .single();

        if (insertError) {
          console.error(
            "DATABASE ERROR:",
            insertError.message,
            insertError.code,
          );

          throw new Error(
            `Gagal menyimpan hasil ke database: ${insertError.message}`,
          );
        }

        console.log("IDENTIFIKASI: hasil lengkap berhasil disimpan");

        // Mengirim hasil ke aplikasi.
        return Response.json({
          success: true,
          message: "Identifikasi sampah berhasil.",
          data: savedData,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        console.error("IDENTIFIKASI GAGAL PADA TAHAP:", stage);

        console.error("DETAIL ERROR:", message);

        const status = error instanceof UpstreamApiError ? 502 : 500;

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
