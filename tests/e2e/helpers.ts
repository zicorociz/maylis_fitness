import { createClient } from "@supabase/supabase-js";

const url = process.env.VITE_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const EMAIL = "uji@example.com";
export const PASSWORD = "kata-sandi-uji-1";

/** Menghapus semua akun. Hanya boleh menyentuh Supabase lokal. */
export async function wipeLocalUsers() {
  const host = url ? new URL(url).hostname : "";
  if (!["127.0.0.1", "localhost"].includes(host))
    throw new Error("Tes e2e menghapus akun, jadi hanya boleh dijalankan terhadap Supabase lokal.");
  if (!serviceKey)
    throw new Error("SUPABASE_SERVICE_ROLE_KEY lokal belum diisi di .env.e2e.local.");
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.admin.listUsers();
  if (error) throw error;
  for (const u of data.users) await admin.auth.admin.deleteUser(u.id);
  return admin;
}
