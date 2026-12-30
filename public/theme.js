// Dijalankan sebelum render supaya mode gelap tidak berkedip. Berkas terpisah agar CSP tetap ketat.
(function () {
  var choice = "system";
  try {
    choice = localStorage.getItem("mybody_theme") || "system";
  } catch {
    /* penyimpanan diblokir: pakai tema sistem */
  }
  var dark =
    choice === "dark" ||
    (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
})();
