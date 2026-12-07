
import { createClient } from "npm:@supabase/supabase-js@2";

const deno = (globalThis as any).Deno;

// =====================================================
// SUPABASE CONFIGURATION
// =====================================================

const SUPABASE_URL = deno.env.get("SUPABASE_URL");

const SUPABASE_ANON_KEY = deno.env.get("SUPABASE_ANON_KEY");
const SUPABASE_PUBLISHABLE_KEY = deno.env.get(
  "SUPABASE_PUBLISHABLE_KEY",
);

const SUPABASE_SERVICE_KEY =
  deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  deno.env.get("SUPABASE_SECRET_KEY");

const PUBLIC_KEYS = [
  SUPABASE_ANON_KEY,
  SUPABASE_PUBLISHABLE_KEY,
].filter(Boolean);

const AUTH_KEY =
  SUPABASE_ANON_KEY ?? SUPABASE_PUBLISHABLE_KEY;

// =====================================================
// CORS
// =====================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

// =====================================================
// CLIENTS
// =====================================================

const admin =
  SUPABASE_URL && SUPABASE_SERVICE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

const authClient =
  SUPABASE_URL && AUTH_KEY
    ? createClient(SUPABASE_URL, AUTH_KEY, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

// =====================================================
// HELPERS
// =====================================================

const normalizeUsername = (value: string) =>
  value.trim().toLowerCase();

const isValidPassword = (password: string) =>
  password.length >= 8 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /[0-9]/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

function databaseError(error: any) {
  return {
    message: error?.message ?? "Unknown database error",
    code: error?.code ?? null,
    details: error?.details ?? null,
    hint: error?.hint ?? null,
  };
}

// =====================================================
// LOGIN ATTEMPT FUNCTIONS
// =====================================================

async function recordFailure(username: string) {
  if (!admin) {
    throw new Error("Admin client belum tersedia.");
  }

  const { data, error } = await admin.rpc(
    "rilo_record_login_failure",
    { p_username: username },
  );

  if (error) {
    console.error("RECORD LOGIN FAILURE:", databaseError(error));
    throw new Error("Gagal memproses percobaan login.");
  }

  return Array.isArray(data) ? data[0] : data;
}

// =====================================================
// SIGNUP
// =====================================================

async function handleSignup(body: any) {
  if (!admin || !authClient) {
    return response({
      success: false,
      message: "Konfigurasi Supabase server belum lengkap.",
    }, 500);
  }

  const username = normalizeUsername(body.username ?? "");
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return response({
      success: false,
      message:
        "Username harus 3–24 karakter dan hanya boleh menggunakan huruf kecil, angka, serta underscore.",
    }, 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response({
      success: false,
      message: "Format email tidak valid.",
    }, 400);
  }

  if (!isValidPassword(password)) {
    return response({
      success: false,
      message:
        "Password minimal 8 karakter dan harus mengandung huruf besar, huruf kecil, angka, serta simbol.",
    }, 400);
  }

  // Periksa username pada tabel public.rilo_profiles.
  const {
    data: existingProfile,
    error: profileError,
  } = await admin
    .schema("public")
    .from("rilo_profiles")
    .select("user_id")
    .eq("username", username)
    .limit(1)
    .maybeSingle();

  if (profileError) {
    const detail = databaseError(profileError);

    console.error("USERNAME QUERY ERROR:", detail);

    return response({
      success: false,
      message: "Database error: " + detail.message,
      code: detail.code,
      details: detail.details,
      hint: detail.hint,
    }, 500);
  }

  if (existingProfile) {
    return response({
      success: false,
      message: "Username sudah digunakan.",
    }, 409);
  }

  // Buat akun melalui Supabase Auth.
  const { data, error } = await authClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
      },
    },
  });

  if (error) {
    console.error("SIGNUP ERROR:", {
      message: error.message,
      code: error.code,
    });

    if (
      error.code === "user_already_exists" ||
      error.code === "email_exists"
    ) {
      return response({
        success: false,
        message:
          "Email sudah terdaftar atau tidak dapat digunakan.",
      }, 409);
    }

    return response({
      success: false,
      message: error.message,
    }, 400);
  }

  return response({
    success: true,
    message:
      "Pendaftaran berhasil. Silakan periksa email untuk melakukan verifikasi sebelum login.",
    requiresEmailVerification: true,
    userId: data.user?.id ?? null,
  });
}

// =====================================================
// LOGIN
// =====================================================

async function handleLogin(body: any) {
  if (!admin || !authClient) {
    return response({
      success: false,
      message: "Konfigurasi Supabase server belum lengkap.",
    }, 500);
  }

  const username = normalizeUsername(body.username ?? "");
  const password = String(body.password ?? "");

  if (!/^[a-z0-9_]{3,24}$/.test(username) || !password) {
    return response({
      success: false,
      message: "Username atau password tidak valid.",
    }, 400);
  }

  // Periksa status lockout.
  const { data: lockout, error: lockError } = await admin.rpc(
    "rilo_get_lockout",
    { p_username: username },
  );

  if (lockError) {
    console.error("LOCKOUT ERROR:", databaseError(lockError));

    return response({
      success: false,
      message: "Gagal memeriksa keamanan akun.",
    }, 500);
  }

  if (lockout) {
    return response({
      success: false,
      locked: true,
      lockedUntil: lockout,
      message:
        "Akun sementara dikunci karena terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.",
    }, 429);
  }

  // Cari email berdasarkan username.
  const { data: email, error: lookupError } = await admin.rpc(
    "rilo_lookup_email_by_username",
    { p_username: username },
  );

  if (lookupError) {
    console.error("USERNAME LOOKUP ERROR:", databaseError(lookupError));

    return response({
      success: false,
      message: "Gagal memproses login.",
    }, 500);
  }

  if (!email) {
    await recordFailure(username);

    return response({
      success: false,
      message: "Username atau password salah.",
    }, 401);
  }

  // Verifikasi password.
  const { data, error } =
    await authClient.auth.signInWithPassword({
      email,
      password,
    });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return response({
        success: false,
        message:
          "Email belum diverifikasi. Silakan periksa kotak masuk email.",
        requiresEmailVerification: true,
      }, 403);
    }

    if (error.code === "invalid_credentials") {
      const failure = await recordFailure(username);

      const attempts = failure?.failed_attempts ?? 0;
      const locked = Boolean(failure?.locked_until);

      return response({
        success: false,
        locked,
        attemptsRemaining: Math.max(0, 3 - attempts),
        lockedUntil: failure?.locked_until ?? null,
        message: locked
          ? "Tiga kali gagal login. Akun dikunci selama 15 menit."
          : "Username atau password salah.",
      }, locked ? 429 : 401);
    }

    console.error("LOGIN ERROR:", {
      message: error.message,
      code: error.code,
    });

    return response({
      success: false,
      message: error.message,
    }, 400);
  }

  // Hapus riwayat kegagalan setelah login berhasil.
  const { error: clearError } = await admin.rpc(
    "rilo_clear_login_failures",
    { p_username: username },
  );

  if (clearError) {
    console.error(
      "CLEAR LOGIN FAILURE ERROR:",
      databaseError(clearError),
    );
  }

  return response({
    success: true,
    message: "Login berhasil.",
    session: data.session,
    user: data.user,
  });
}

// =====================================================
// MAIN EDGE FUNCTION
// =====================================================

deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return response({
      success: false,
      message: "Method tidak diizinkan.",
    }, 405);
  }

  // Validasi konfigurasi server.
  if (!SUPABASE_URL || !AUTH_KEY || !SUPABASE_SERVICE_KEY) {
    console.error("SUPABASE CONFIGURATION INCOMPLETE:", {
      hasUrl: Boolean(SUPABASE_URL),
      hasAnonKey: Boolean(SUPABASE_ANON_KEY),
      hasPublishableKey: Boolean(SUPABASE_PUBLISHABLE_KEY),
      hasServiceKey: Boolean(SUPABASE_SERVICE_KEY),
    });

    return response({
      success: false,
      message: "Konfigurasi server Supabase belum lengkap.",
    }, 500);
  }

  // Terima anon key maupun publishable key yang valid.
  const incomingKey = req.headers.get("apikey");

  if (!incomingKey || !PUBLIC_KEYS.includes(incomingKey)) {
    return response({
      success: false,
      message: "API key tidak valid.",
    }, 401);
  }

  try {
    const body = await req.json();

    if (body.action === "signup") {
      return await handleSignup(body);
    }

    if (body.action === "login") {
      return await handleLogin(body);
    }

    return response({
      success: false,
      message: "Action tidak dikenal.",
    }, 400);
  } catch (error: any) {
    console.error("RILO AUTH UNHANDLED ERROR:", {
      message: error?.message,
      stack: error?.stack,
    });

    return response({
      success: false,
      message: error?.message ?? "Terjadi kesalahan pada server.",
    }, 500);
  }
});