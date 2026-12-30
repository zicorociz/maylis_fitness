/** Mengubah error teknis menjadi kalimat yang bisa ditindaklanjuti. */
export function friendlyError(error: unknown): string {
  const e = (error ?? {}) as { message?: string; code?: string; status?: number };
  const text = e.message ?? "";
  if (
    /failed to fetch|networkerror|load failed|network request/i.test(text) ||
    (typeof navigator !== "undefined" && !navigator.onLine)
  )
    return "Tidak terhubung ke server. Periksa koneksi internet, lalu coba lagi.";
  if (/invalid login credentials/i.test(text)) return "Email atau kata sandi salah.";
  if (/email not confirmed/i.test(text))
    return "Email belum dikonfirmasi. Buka tautan di email Anda dulu.";
  if (/single_account_only|database error saving new user/i.test(text))
    return "Aplikasi ini hanya untuk satu akun, dan akunnya sudah terdaftar. Silakan masuk.";
  if (/already registered/i.test(text)) return "Email ini sudah terdaftar. Silakan masuk.";
  if (/signups not allowed|signup is disabled/i.test(text))
    return "Pendaftaran ditutup untuk aplikasi ini.";
  if (/rate limit|too many/i.test(text) || e.status === 429)
    return "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.";
  if (/should be different/i.test(text)) return "Kata sandi baru harus berbeda dari yang lama.";
  if (/password/i.test(text) && /weak|least|short/i.test(text))
    return "Kata sandi minimal 8 karakter.";
  if (/jwt|session/i.test(text) || e.status === 401) return "Sesi berakhir. Silakan masuk lagi.";
  if (e.code === "23505") return "Data dengan nama atau tanggal yang sama sudah ada.";
  if (e.code === "23514" || e.code === "22003")
    return "Ada nilai di luar batas yang wajar. Periksa lagi isiannya.";
  if (/exceeded the maximum allowed size/i.test(text)) return "Ukuran foto terlalu besar.";
  return "Terjadi kesalahan dan data belum tersimpan. Coba lagi.";
}
