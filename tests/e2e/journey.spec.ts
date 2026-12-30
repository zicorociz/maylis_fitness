import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { EMAIL, PASSWORD, wipeLocalUsers } from "./helpers";

test.describe.configure({ mode: "serial" });

let page: Page;
const problems: string[] = [];

test.beforeAll(async ({ browser }) => {
  await wipeLocalUsers();
  page = await (await browser.newContext()).newPage();
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
});
test.afterAll(() => page.close());

const nav = (name: string) =>
  page.getByRole("navigation").getByRole("link", { name }).last().click();
const sheet = () => page.getByRole("dialog");
/** Simpan lalu tunggu lembar tertutup, supaya langkah berikutnya melihat data terbaru. */
async function saveSheet() {
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(sheet()).toHaveCount(0);
}

test("mendaftar, lalu onboarding menolak isian yang salah", async () => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Buat akun Anda" })).toBeVisible();
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Kata sandi").fill("pendek");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await expect(page.getByRole("alert")).toContainText("minimal 8 karakter");
  await page.getByLabel("Kata sandi").fill(PASSWORD);
  await page.getByRole("button", { name: "Buat akun" }).click();

  await expect(page.getByRole("heading", { name: "Kondisi awal Anda" })).toBeVisible();
  await page.getByRole("button", { name: "Mulai 90 hari" }).click();
  await expect(page.getByText("Usia wajib diisi.")).toBeVisible();
  await page.getByLabel("Nama panggilan").fill("Uji");
  await page.getByLabel("Usia").fill("30");
  await page.getByLabel("Tinggi badan").fill("170");
  await page.getByLabel("Berat badan").fill("60");
  await expect(page.getByLabel("Awal", { exact: true })).toHaveValue("62");
  await page.getByRole("button", { name: "Mulai 90 hari" }).click();
  await expect(page.getByRole("heading", { name: "Halo, Uji" })).toBeVisible();
  await expect(page.getByText("Hari 1 dari 90")).toBeVisible();
});

test("berat badan memperbarui dashboard dan bertahan setelah muat ulang", async () => {
  await page.getByRole("button", { name: "Timbang" }).click();
  await sheet().getByLabel("Berat badan").fill("60,5");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("+0,5 kg")).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "Progres menuju target berat" }),
  ).toHaveAttribute("aria-valuenow", "25");
  await page.reload();
  await expect(page.getByText("+0,5 kg")).toBeVisible();
});

test("mencatat, mengedit, dan menghapus makanan", async () => {
  await nav("Nutrition");
  await page.getByRole("button", { name: "Tambah sarapan" }).click();
  await sheet().getByRole("searchbox").fill("telur ayam");
  await sheet()
    .getByRole("button", { name: /^Telur ayam rebus/ })
    .click();
  await sheet().getByRole("button", { name: "Tambah jumlah porsi" }).click();
  await sheet().getByRole("button", { name: "Tambah jumlah porsi" }).click();
  await expect(sheet().getByText("≈ 160 kkal · 13 g protein")).toBeVisible();
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("button", { name: "Edit Telur ayam rebus" })).toContainText(
    "160 kkal",
  );
  await expect(page.getByText("Sisa 1.740 kkal")).toBeVisible();

  await page.getByRole("button", { name: "Edit Telur ayam rebus" }).click();
  await sheet().getByLabel("Kalori per porsi").fill("90");
  await sheet().getByLabel("Simpan juga angka ini di database makanan").check();
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("button", { name: "Edit Telur ayam rebus" })).toContainText(
    "180 kkal",
  );

  // Makanan baru langsung bisa dipakai, dan muncul di riwayat.
  await page.getByRole("button", { name: "Tambah makan siang" }).click();
  await sheet().getByRole("button", { name: "Makanan baru" }).click();
  await sheet().getByLabel("Nama makanan").fill("Nasi campur uji");
  await sheet().getByLabel("Kalori per porsi").fill("600");
  await sheet().getByLabel("Protein per porsi").fill("52");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await sheet().getByLabel("Biaya tambahan").fill("25000");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Biaya makanan tambahan Rp25.000")).toBeVisible();
  await expect(page.getByText("Target 65–75 g tercapai")).toBeVisible();

  await page.getByRole("button", { name: "Tambah camilan" }).click();
  await sheet()
    .getByRole("button", { name: /^Nasi campur uji/ })
    .click();
  await saveSheet();
  await page.getByRole("button", { name: "Edit Nasi campur uji" }).last().click();
  await sheet().getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByRole("button", { name: "Edit Nasi campur uji" })).toHaveCount(1);

  await page.getByRole("link", { name: "Database" }).click();
  await page.getByLabel("Cari").fill("telur ayam");
  await expect(page.getByText("1 butir · 90 kkal")).toBeVisible();
  await page.getByRole("button", { name: "Jadikan Telur ayam rebus favorit" }).click();
  await expect(
    page.getByRole("button", { name: "Hapus Telur ayam rebus dari favorit" }),
  ).toBeVisible();
});

test("menyalin menu hari sebelumnya", async () => {
  await nav("Nutrition");
  await page.getByRole("button", { name: "Hari sebelumnya" }).click();
  await page.getByRole("button", { name: "Tambah makan malam" }).click();
  await sheet().getByRole("button", { name: "Semua" }).click();
  await sheet()
    .getByRole("button", { name: /^Capcay/ })
    .click();
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("button", { name: "Edit Capcay" })).toBeVisible();
  await page.getByRole("button", { name: "Hari berikutnya" }).click();
  await page.getByRole("button", { name: "Salin hari sebelumnya" }).click();
  await expect(page.getByRole("button", { name: "Edit Capcay" })).toBeVisible();
});

test("air minum: tambah, ubah, hapus, dan target tercapai", async () => {
  await page.getByRole("button", { name: "+ 500 ml" }).click();
  await expect(page.getByText("0,5 / 2 L")).toBeVisible();
  await page.getByText("1 catatan").click();
  await page.getByRole("button", { name: "Edit 500 ml" }).click();
  await sheet().getByLabel("Jumlah (ml)", { exact: true }).fill("2000");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("2 / 2 L")).toBeVisible();
  await page.getByRole("button", { name: "+ 250 ml" }).click();
  await expect(page.getByText("2,25 / 2 L")).toBeVisible();
  await page.getByRole("button", { name: "Hapus 250 ml" }).click();
  await expect(page.getByText("2 / 2 L")).toBeVisible();
});

test("kebiasaan tercentang otomatis dan bisa diubah manual", async () => {
  await nav("Dashboard");
  for (const name of [
    "Sarapan",
    "Makan siang",
    "Makan malam",
    "Mencapai target protein",
    "Mencapai target air",
  ])
    await expect(page.getByRole("checkbox", { name })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Camilan" })).not.toBeChecked();
  const sleep = page.getByRole("checkbox", { name: "Tidur 7–9 jam" });
  await sleep.click();
  await expect(sleep).toBeChecked();
  await page.reload();
  await expect(sleep).toBeChecked();
  await expect(page.getByText("1 hari", { exact: true })).toBeVisible();
});

test("latihan: catat set, timer, selesai, dan riwayat", async () => {
  await nav("Workout");
  await page.getByRole("button", { name: "Latihan lain" }).click();
  await sheet().getByRole("button", { name: "Buka latihan" }).click();
  await expect(page.getByRole("heading", { name: "Workout A" })).toBeVisible();
  const reps = page.getByLabel("Bodyweight Squat set 1 (rep)", { exact: true });
  await expect(reps).toHaveValue("8");
  await reps.fill("11");
  await page.getByRole("button", { name: "Simpan Bodyweight Squat set 1" }).click();
  await expect(page.getByRole("button", { name: "Batalkan Bodyweight Squat set 1" })).toBeVisible();
  await expect(page.getByRole("timer")).toContainText("Istirahat 1:1");
  await page.getByRole("button", { name: "Tutup timer" }).click();
  await page
    .getByRole("group", { name: "Tingkat kesulitan Bodyweight Squat" })
    .getByRole("button", { name: "Ringan" })
    .click();
  await page.reload();
  await expect(reps).toHaveValue("11");
  await expect(
    page
      .getByRole("group", { name: "Tingkat kesulitan Bodyweight Squat" })
      .getByRole("button", { name: "Ringan" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Selesai latihan" }).click();
  await sheet().getByRole("button", { name: "3 Pas" }).click();
  await sheet().getByLabel("Durasi").fill("25");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("link", { name: /Workout A.*25 menit.*Selesai/ })).toBeVisible();
  await page.getByRole("button", { name: "Lihat tabel" }).click();
  await expect(page.getByRole("cell", { name: "11" })).toBeVisible();
});

test("berhenti karena nyeri tidak dianggap gagal", async () => {
  await page.getByRole("button", { name: "Latihan lain" }).click();
  await sheet().getByLabel("Latihan").selectOption("B");
  await sheet().getByRole("button", { name: "Buka latihan" }).click();
  await page.getByRole("button", { name: /Berhenti/ }).click();
  await sheet().getByRole("button", { name: "Ada nyeri" }).click();
  await expect(page.getByText("Istirahat dulu hari ini")).toBeVisible();
  await page.getByRole("button", { name: "Hapus sesi" }).click();
  await sheet().getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByRole("heading", { name: "Workout", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Workout B/ })).toHaveCount(0);
});

test("mengatur jadwal latihan", async () => {
  await page.getByRole("button", { name: "Atur" }).click();
  await sheet().getByLabel("Set per gerakan").selectOption("3");
  await sheet().getByLabel("Durasi hari Selasa dalam menit").fill("30");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("3 set per gerakan")).toBeVisible();
  await expect(page.getByText("Jalan kaki 30 menit").first()).toBeVisible();
});

test("ukuran tubuh dan foto privat", async () => {
  await nav("Progress");
  await page.getByRole("button", { name: "Ukuran" }).click();
  await page.getByRole("button", { name: "Catat" }).click();
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(sheet().getByRole("alert")).toContainText("minimal satu ukuran");
  await sheet().getByLabel("Lengan").fill("25,5");
  await sheet().getByLabel("Pinggang").fill("70");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Lengan 25,5 · Pinggang 70")).toBeVisible();

  await page.getByRole("button", { name: "Foto" }).click();
  await page.getByRole("button", { name: "Tambah" }).click();
  await sheet().getByLabel("Foto", { exact: true }).setInputFiles("public/icon-512.png");
  await sheet().getByRole("button", { name: "Simpan foto" }).click();
  await expect(page.getByRole("img", { name: /Foto depan/ }).first()).toBeVisible();

  // Tanpa sesi, foto tidak bisa dibaca maupun didaftar walau path-nya diketahui.
  const url = process.env.VITE_SUPABASE_URL!;
  const anon = createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const owner = createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  await owner.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
  const { data } = await owner.from("progress_photos").select("storage_path").single();
  expect(
    (await owner.storage.from("progress-photos").download(data!.storage_path)).error,
  ).toBeNull();
  expect(
    (await anon.storage.from("progress-photos").download(data!.storage_path)).error,
  ).not.toBeNull();
  expect(
    (await fetch(`${url}/storage/v1/object/public/progress-photos/${data!.storage_path}`)).ok,
  ).toBe(false);
  expect((await anon.from("weight_logs").select("*")).error).not.toBeNull();

  await page.getByRole("button", { name: /Hapus foto depan/ }).click();
  await sheet().getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByRole("img", { name: /Foto depan/ })).toHaveCount(0);
  const folder = data!.storage_path.split("/")[0];
  expect((await owner.storage.from("progress-photos").list(folder)).data).toEqual([]);
});

test("laporan, program, dan riwayat kebiasaan memakai data aktual", async () => {
  await page.goto("/report");
  await expect(page.getByText("60,5 kg").first()).toBeVisible();
  await expect(page.getByText("Bodyweight Squat")).toBeVisible();
  await page.goto("/program");
  await expect(page.getByRole("heading", { name: "Fase 1: Adaptation" })).toBeVisible();
  await page.goto("/habits");
  await expect(page.getByText("1 dari 1 hari").first()).toBeVisible();
});

test("target, pengingat, tema, dan unduh data", async () => {
  await nav("Profile");
  await page.getByRole("button", { name: "Edit" }).last().click();
  await sheet().getByLabel("Kalori minimum").fill("2500");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(sheet().getByText("Harus sama atau di atas minimum.")).toBeVisible();
  await sheet().getByLabel("Kalori maksimum").fill("2700");
  await sheet().getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("2.500–2.700 kkal")).toBeVisible();
  await page.getByRole("button", { name: "Gelap" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Unduh data saya" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^mybody-journey-.*\.json$/);

  await page.getByRole("link", { name: "Pengingat" }).click();
  await page.getByRole("switch", { name: "Pengingat makan siang" }).click();
  await expect(page.getByLabel("Jam makan siang 1")).toHaveValue("12:30");
  const [ics] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Unduh kalender (.ics)" }).click(),
  ]);
  expect(ics.suggestedFilename()).toBe("pengingat-mybody.ics");
});

test("keluar, akun kedua ditolak, lalu masuk lagi dengan data utuh", async () => {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Keluar" }).click();
  await sheet().getByRole("button", { name: "Keluar" }).click();
  await expect(page.getByRole("heading", { name: "Masuk" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Buat akun" })).toHaveCount(0);
  const client = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,
  );
  expect(
    (await client.auth.signUp({ email: "lain@example.com", password: PASSWORD })).error,
  ).not.toBeNull();

  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Kata sandi").fill("salah-sekali");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("alert")).toContainText("Email atau kata sandi salah");
  problems.length = Math.max(
    0,
    problems.findIndex((p) => p.includes("400")),
  );
  await page.getByLabel("Kata sandi").fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByText("+0,5 kg")).toBeVisible();
});

test("lupa kata sandi lewat tautan email", async ({ browser }) => {
  const fresh = await (await browser.newContext()).newPage();
  await fresh.goto("/login");
  await fresh.getByRole("button", { name: "Lupa kata sandi?" }).click();
  await fresh.getByLabel("Email").fill(EMAIL);
  const since = Date.now() - 1000;
  await fresh.getByRole("button", { name: "Kirim tautan" }).click();
  await expect(fresh.getByRole("status")).toContainText("tautan pengaturan ulang");
  const mail = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
  let link = "";
  await expect(async () => {
    const { messages } = await (await fetch(`${mail}/api/v1/messages`)).json();
    const latest = messages.find((m: { Created: string }) => Date.parse(m.Created) >= since);
    const { Text } = await (await fetch(`${mail}/api/v1/message/${latest.ID}`)).json();
    link = /https?:\/\/\S+verify\S+/.exec(Text)![0].replace(/[)\]]+$/, "");
  }).toPass();
  await fresh.goto(link);
  await expect(fresh.getByRole("heading", { name: "Kata sandi baru" })).toBeVisible();
  await fresh.getByLabel("Kata sandi baru").fill("kata-sandi-baru-2");
  await fresh.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(fresh.getByRole("heading", { name: "Halo, Uji" })).toBeVisible();
  await fresh.close();
});

test("tidak ada error di konsol selama perjalanan", () => {
  expect(problems).toEqual([]);
});
