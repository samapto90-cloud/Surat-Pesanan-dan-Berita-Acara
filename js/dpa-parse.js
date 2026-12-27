function pdfjsUntukDpa() {
  return (typeof globalThis !== "undefined" && (globalThis.pdfjsLib || globalThis["pdfjs-dist/build/pdf"])) || null;
}

function siapkanPdfWorkerDpa() {
  const lib = pdfjsUntukDpa();
  if (!lib || !lib.GlobalWorkerOptions) return lib;
  if (!lib.GlobalWorkerOptions.workerSrc) {
    lib.GlobalWorkerOptions.workerSrc = "js/vendor/pdf.worker.min.js?v=20261227paket";
  }
  return lib;
}

function angkaRupiahDpa(teks) {
  const nilai = [];
  const pola = /Rp\s*([\d.]+),(\d{2})/g;
  let cocok;
  while ((cocok = pola.exec(String(teks || "")))) {
    nilai.push(Number(String(cocok[1]).replace(/\./g, "")) || 0);
  }
  return nilai;
}

function paguDariBarisDpa(teks) {
  const nilai = angkaRupiahDpa(teks);
  if (nilai.length >= 2) return nilai[1];
  if (nilai.length === 1) return nilai[0];
  return 0;
}

function rapikanTeksDpa(teks) {
  return String(teks || "").replace(/\s+/g, " ").trim();
}

function buangJumlahDpa(teks) {
  return rapikanTeksDpa(String(teks || "").replace(/Rp\s*[\d.]+,\d{2}/g, " ").replace(/\b0\s*%/g, " "));
}

function pecahKodeNamaDpa(teks) {
  const isi = rapikanTeksDpa(teks);
  const cocok = isi.match(/^([0-9]+(?:\.[0-9]+)*)\s*-\s*(.+)$/);
  if (cocok) return { kode: cocok[1], nama: rapikanTeksDpa(cocok[2]) };
  return { kode: "", nama: isi };
}

function kodeRekeningDaun(teks) {
  const cocok = String(teks || "").match(/^(5(?:\.\d+){5})\b(.*)$/);
  return cocok ? { kode: cocok[1], sisa: rapikanTeksDpa(cocok[2]) } : null;
}

function kodeRekeningInduk(teks) {
  return /^(5(?:\.\d+){1,4})\b/.test(String(teks || ""));
}

function barisAbaikanUraianDpa(teks) {
  const isi = String(teks || "");
  return !isi
    || /^\[/.test(isi)
    || /^Sumber\b/i.test(isi)
    || /^Rp/.test(isi)
    || /^Jumlah Anggaran/i.test(isi)
    || /Rincian Perhitungan|Kode Rekening|Koefisien|Tolak Ukur|Sebelum|Setelah/i.test(isi)
    || Boolean(kodeRekeningDaun(isi))
    || kodeRekeningInduk(isi);
}

function barisDariItemPdf(items) {
  const baris = [];
  (items || []).forEach((item) => {
    const teks = String(item && item.str || "");
    if (!teks.trim() || !item.transform) return;
    const x = item.transform[4];
    const y = item.transform[5];
    let row = baris.find((calon) => Math.abs(calon.y - y) < 2.2);
    if (!row) {
      row = { y, bagian: [] };
      baris.push(row);
    }
    row.bagian.push({ x, teks });
  });
  baris.sort((a, b) => b.y - a.y);
  return baris.map((row) => rapikanTeksDpa(row.bagian.sort((a, b) => a.x - b.x).map((bagian) => bagian.teks).join(" ")));
}

function uraianRekeningDpa(lines, idx, sisa) {
  let uraian = buangJumlahDpa(sisa);
  if (uraian) return uraian;
  const sebelum = lines[idx - 1] || "";
  const sesudah = lines[idx + 1] || "";
  if (!barisAbaikanUraianDpa(sebelum)) uraian = buangJumlahDpa(sebelum);
  if (!barisAbaikanUraianDpa(sesudah)) uraian = rapikanTeksDpa((uraian + " " + buangJumlahDpa(sesudah)).trim());
  return uraian;
}

function bacaPekerjaanDpa(lines, idx) {
  const awal = String(lines[idx] || "").replace(/^\[\s*#\s*\]\s*/, "");
  let nama = buangJumlahDpa(awal);
  let pagu = paguDariBarisDpa(awal);
  let i = idx + 1;
  while (i < lines.length) {
    const next = lines[i] || "";
    if (!next || /^\[/.test(next) || /^Sumber\b/i.test(next) || /^Jumlah Anggaran/i.test(next) || kodeRekeningDaun(next) || kodeRekeningInduk(next)) break;
    if (/^Rp/.test(next)) {
      if (!pagu) pagu = paguDariBarisDpa(next);
      break;
    }
    nama = rapikanTeksDpa(nama + " " + buangJumlahDpa(next));
    if (!pagu) pagu = paguDariBarisDpa(next);
    i += 1;
    if (paguDariBarisDpa(next)) break;
  }
  if (!pagu) {
    const berikut = lines[idx + 1] || "";
    if (/^Rp/.test(berikut)) pagu = paguDariBarisDpa(berikut);
  }
  return { nama, pagu };
}

function parseBarisDpa(lines) {
  const hasil = {
    nomorDokumen: "",
    kegiatan: "",
    kodeKegiatan: "",
    subKegiatan: "",
    kodeSubKegiatan: "",
    sumberDana: "",
    pagu: 0,
    rincian: []
  };
  let rekening = null;
  const tutupRekening = () => {
    if (rekening) hasil.rincian.push(rekening);
    rekening = null;
  };
  (lines || []).forEach((line, idx) => {
    const isi = rapikanTeksDpa(line);
    if (!isi) return;
    const nomor = isi.match(/^Nomor\s+(?:DPA|DPPA)\s*:\s*(.+)$/i);
    if (nomor && !hasil.nomorDokumen) hasil.nomorDokumen = rapikanTeksDpa(nomor[1]);
    const kegiatan = isi.match(/^Kegiatan\s*:\s*(.+)$/i);
    if (kegiatan) {
      const pecah = pecahKodeNamaDpa(kegiatan[1]);
      hasil.kodeKegiatan = pecah.kode;
      hasil.kegiatan = pecah.nama;
    }
    const sub = isi.match(/^Sub Kegiatan\s*:\s*(.+)$/i);
    if (sub) {
      const pecah = pecahKodeNamaDpa(sub[1]);
      hasil.kodeSubKegiatan = pecah.kode;
      hasil.subKegiatan = pecah.nama;
    }
    const sumber = isi.match(/^Sumber Pendanaan\s*:\s*(.+)$/i);
    if (sumber && !hasil.sumberDana) hasil.sumberDana = rapikanTeksDpa(sumber[1]);
    const alokasi = isi.match(/^Alokasi Tahun\s*:\s*(.+)$/i);
    if (alokasi && !hasil.pagu) hasil.pagu = paguDariBarisDpa(alokasi[1]);
    const daun = kodeRekeningDaun(isi);
    if (daun) {
      tutupRekening();
      rekening = {
        kode: daun.kode,
        uraian: uraianRekeningDpa(lines, idx, daun.sisa),
        pagu: paguDariBarisDpa(daun.sisa) || paguDariBarisDpa(isi),
        pekerjaan: []
      };
      return;
    }
    if (kodeRekeningInduk(isi)) {
      tutupRekening();
      return;
    }
    if (/^\[\s*#\s*\]/.test(isi) && rekening) {
      const kerja = bacaPekerjaanDpa(lines, idx);
      if (kerja.nama) rekening.pekerjaan.push(kerja);
    }
  });
  tutupRekening();
  if (!hasil.pagu) {
    hasil.pagu = hasil.rincian.reduce((jumlah, row) => jumlah + (Number(row.pagu) || 0), 0);
  }
  return hasil;
}

async function parseDpaPdfBlob(blob) {
  const lib = siapkanPdfWorkerDpa();
  if (!lib || typeof lib.getDocument !== "function") throw new Error("Pembaca PDF belum siap.");
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await lib.getDocument({ data, isEvalSupported: false }).promise;
  const lines = [];
  for (let nomor = 1; nomor <= doc.numPages; nomor += 1) {
    const page = await doc.getPage(nomor);
    const content = await page.getTextContent();
    lines.push.apply(lines, barisDariItemPdf(content.items));
  }
  return parseBarisDpa(lines);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { parseBarisDpa, barisDariItemPdf, parseDpaPdfBlob, paguDariBarisDpa };
}
