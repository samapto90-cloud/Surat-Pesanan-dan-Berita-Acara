const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const HARI = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRupiah(angka, withSymbol = true) {
  const n = Math.round(Number(angka) || 0);
  const s = n.toLocaleString("id-ID");
  return withSymbol ? "Rp " + s : s;
}

function terbilangCore(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  const satuan = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
  if (n < 12) return satuan[n];
  if (n < 20) return terbilangCore(n - 10) + " Belas";
  if (n < 100) return terbilangCore(Math.floor(n / 10)) + " Puluh" + (n % 10 ? " " + terbilangCore(n % 10) : "");
  if (n < 200) return "Seratus" + (n - 100 ? " " + terbilangCore(n - 100) : "");
  if (n < 1000) return terbilangCore(Math.floor(n / 100)) + " Ratus" + (n % 100 ? " " + terbilangCore(n % 100) : "");
  if (n < 2000) return "Seribu" + (n - 1000 ? " " + terbilangCore(n - 1000) : "");
  if (n < 1e6) return terbilangCore(Math.floor(n / 1000)) + " Ribu" + (n % 1000 ? " " + terbilangCore(n % 1000) : "");
  if (n < 1e9) return terbilangCore(Math.floor(n / 1e6)) + " Juta" + (n % 1e6 ? " " + terbilangCore(n % 1e6) : "");
  if (n < 1e12) return terbilangCore(Math.floor(n / 1e9)) + " Miliar" + (n % 1e9 ? " " + terbilangCore(n % 1e9) : "");
  return terbilangCore(Math.floor(n / 1e12)) + " Triliun" + (n % 1e12 ? " " + terbilangCore(n % 1e12) : "");
}

function terbilangRupiah(angka) {
  const n = Math.round(Number(angka) || 0);
  if (n === 0) return "Nol Rupiah";
  return (n < 0 ? "Minus " : "") + terbilangCore(Math.abs(n)).replace(/\s+/g, " ").trim() + " Rupiah";
}

function parseDateSafe(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return null;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function formatTanggalIndo(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d || isNaN(d.getTime())) return "-";
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

function hariIndo(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d || isNaN(d.getTime())) return "-";
  return HARI[d.getDay()];
}

function kalimatTanggalLengkap(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d || isNaN(d.getTime())) return "-";
  return `Pada hari ${HARI[d.getDay()]} tanggal ${terbilangCore(d.getDate())} bulan ${BULAN[d.getMonth()]} tahun ${terbilangCore(d.getFullYear())}`;
}

function formatTanggalHariIndo(date) {
  const d = parseDateSafe(date);
  if (!d || isNaN(d.getTime())) {
    return { hari: "-", tanggalEyd: "-", tanggalAngka: "-", tanggalPanjang: "-", bulan: "-", tahunEyd: "-" };
  }
  const hari = HARI[d.getDay()];
  const tanggalEyd = terbilangCore(d.getDate());
  const bulan = BULAN[d.getMonth()];
  const tahunEyd = terbilangCore(d.getFullYear());
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const tanggalAngka = `${dd} - ${mm} - ${d.getFullYear()}`;
  return {
    hari,
    tanggalEyd,
    tanggalAngka,
    tanggalPanjang: `Pada hari ${hari} tanggal ${tanggalEyd} bulan ${bulan} tahun ${tahunEyd} (${tanggalAngka})`,
    bulan,
    tahunEyd
  };
}

function formatTanggalDdMmYyyy(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d || isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${d.getFullYear()}`;
}

function kalimatKomparisiTanggal(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d || isNaN(d.getTime())) return "-";
  return `${HARI[d.getDay()]}, tanggal ${terbilangCore(d.getDate())}, bulan ${BULAN[d.getMonth()]}, tahun ${terbilangCore(d.getFullYear())} (${formatTanggalDdMmYyyy(dateStr)})`;
}

function formatAngkaId(angka, sen) {
  const n = Number(angka) || 0;
  if (sen) return n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return Math.round(n).toLocaleString("id-ID");
}

function teksMemuatAngkaUtuh(teks, angka, sen) {
  const sumber = String(teks || "");
  const nilai = Number(angka) || 0;
  if (!(nilai > 0) || !sumber) return false;
  const kandidat = [String(Math.round(nilai)), formatAngkaId(nilai, Boolean(sen))];
  return kandidat.some((token) => {
    if (!token) return false;
    const aman = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^0-9])" + aman + "([^0-9]|$)").test(sumber);
  });
}

function formatPersenId(angka, digit) {
  const n = Number(angka);
  if (!Number.isFinite(n)) return "-";
  return n.toLocaleString("id-ID", { minimumFractionDigits: digit == null ? 2 : digit, maximumFractionDigits: digit == null ? 2 : digit });
}

function kotaDariPemda(pemda) {
  const text = String(pemda || "").replace(/^PEMERINTAH\s+/i, "").trim();
  if (!text) return "Batam";
  const nama = text.replace(/^KOTA\s+/i, "").replace(/^KABUPATEN\s+/i, "").toLowerCase();
  return nama.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function hitungHariKalender(startStr, endStr) {
  const s = parseDateSafe(startStr);
  const e = parseDateSafe(endStr);
  if (!s || !e || e < s) return 0;
  return Math.floor((e - s) / 86400000) + 1;
}
