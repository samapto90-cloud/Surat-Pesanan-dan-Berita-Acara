function rapikanNomorUndangan(nomor) {
  return String(nomor || "").trim().replace(/\s+\/\s+/g, "/").replace(/\s+\//g, "/").replace(/\/\s+/g, "/");
}

function isoTanggalUndangan(date) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

function tambahHariUndangan(iso, jumlah) {
  const date = parseDateSafe(iso);
  if (!date) return iso;
  date.setDate(date.getDate() + jumlah);
  return isoTanggalUndangan(date);
}

function hariLiburAtauAkhirPekan(iso, hariLiburNasional) {
  const date = parseDateSafe(iso);
  if (!date) return false;
  if (date.getDay() === 0 || date.getDay() === 6) return true;
  return (hariLiburNasional || []).some((row) => row.tanggal === iso);
}

function hariKerjaBerikutnya(iso, hariLiburNasional) {
  let next = iso;
  for (let i = 0; i < 14; i++) {
    next = tambahHariUndangan(next, 1);
    if (!hariLiburAtauAkhirPekan(next, hariLiburNasional)) return next;
  }
  return next;
}

function daftarTanggalUndangan(mulai, selesai) {
  const start = parseDateSafe(mulai);
  const end = parseDateSafe(selesai);
  if (!start || !end || end < start) return [];
  const dates = [];
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    dates.push(isoTanggalUndangan(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function jamKeMenit(jam) {
  const parts = String(jam || "").split(":");
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

function bangunDataUndangan(state, hasilHps) {
  const koreksi = buildKoreksiData(state);
  const cfg = state.undangan || defaultUndanganConfig();
  const k = state.kontrak || {};
  const r = state.rekanan || {};
  const pp = koreksi.pejabatPengadaan;
  const jadwal = (cfg.jadwalPengadaan || []).map((row, idx) => ({
    id: row.id || ("tahap-" + idx),
    namaTahap: row.namaTahap || "",
    tanggalMulai: row.tanggalMulai || "",
    tanggalSelesai: row.tanggalSelesai || row.tanggalMulai || "",
    jamMulai: row.jamMulai || "",
    jamSelesai: row.jamSelesai || "",
    tampilDiUndangan: row.tampilDiUndangan !== false,
    keterangan: row.keterangan || ""
  }));
  const hps = hasilHps || hitungHps(buildHpsData(state));
  return {
    instansi: koreksi.instansi,
    pejabatPengadaan: pp,
    penyedia: { nama: r.nama || "", alamat: r.alamat || "" },
    dokumen: {
      nomorUndangan: rapikanNomorUndangan((k.nomor && k.nomor.undangan) || cfg.nomorUndangan || ""),
      tanggalUndangan: (k.tanggal && k.tanggal.undangan) || cfg.tanggalUndangan || "2026-05-11",
      lampiranUndangan: cfg.lampiranUndangan || "1 (satu) berkas (Dokumen Pengadaan Langsung & BQ tanpa harga)",
      teleponLayananPengadaan: cfg.teleponLayananPengadaan || "(0778) 327082 / (0778) 324442",
      tampilkanLampiranJadwalGantt: Boolean(cfg.tampilkanLampiranJadwalGantt),
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      fontCetak: cfg.fontCetak || "Times New Roman",
      metodePengadaan: koreksi.dokumen.metodePengadaan,
      tanggalHps: (state.hps && state.hps.tanggalHps) || "",
      batasAkhirPemasukan: (state.hps && state.hps.batasAkhirPemasukanPenawaran) || ""
    },
    paket: {
      kodeRup: String((state.anggaran && state.anggaran.kodeRup) || "").replace(/[\s\t]+/g, ""),
      kegiatan: koreksi.paket.kegiatan,
      subKegiatan: koreksi.paket.subKegiatan,
      kodeRekening: koreksi.paket.kodeRekening,
      namaPaket: koreksi.paket.namaPaket,
      objekPekerjaan: koreksi.paket.objekPekerjaan,
      tahunAnggaran: koreksi.paket.tahunAnggaran,
      sumberDana: koreksi.paket.sumberDana,
      lokasi: typeof normalisasiLokasiHps === "function" ? normalisasiLokasiHps(koreksi.paket.lokasi) : koreksi.paket.lokasi,
      nilaiPagu: koreksi.paket.nilaiPagu
    },
    hasilHps: { totalHps: hps.totalHps },
    jadwalPengadaan: jadwal,
    hariLiburNasional: koreksi.hariLiburNasional
  };
}

function rentangGanttUndangan(data) {
  const tanggal = [data.dokumen.tanggalUndangan];
  (data.jadwalPengadaan || []).forEach((row) => {
    if (row.tanggalMulai) tanggal.push(row.tanggalMulai);
    if (row.tanggalSelesai) tanggal.push(row.tanggalSelesai);
  });
  const valid = tanggal.filter((iso) => parseDateSafe(iso)).sort();
  if (!valid.length) return [];
  return daftarTanggalUndangan(valid[0], valid[valid.length - 1]);
}

function sinkronkanTanggalUndangan(state) {
  const jadwal = (state.undangan && state.undangan.jadwalPengadaan) || [];
  const cari = (pola) => jadwal.find((row) => pola.test(row.namaTahap || ""));
  const pemasukan = cari(/pemasukan/i);
  const evaluasi = cari(/evaluasi/i);
  const negosiasi = cari(/negosiasi/i);
  const bahp = cari(/hasil pengadaan|bahp/i);
  const spk = cari(/spk|surat perintah kerja/i);
  if (pemasukan) state.kontrak.tanggal.penawaran = pemasukan.tanggalMulai;
  if (evaluasi) {
    state.kontrak.tanggal.koreksi = evaluasi.tanggalMulai;
    state.kontrak.tanggal.evaluasi = evaluasi.tanggalMulai;
  }
  if (negosiasi) state.kontrak.tanggal.negosiasi = negosiasi.tanggalMulai;
  if (bahp && state.sppbj) state.sppbj.tanggalBahp = bahp.tanggalMulai;
  if (spk) state.kontrak.tanggal.spk = spk.tanggalMulai;
  if (state.hps && pemasukan) state.hps.batasAkhirPemasukanPenawaran = pemasukan.tanggalSelesai || pemasukan.tanggalMulai;
}

function pratinjauGeserLibur(state) {
  const libur = state.hariLiburNasional || [];
  return ((state.undangan && state.undangan.jadwalPengadaan) || []).map((row) => {
    const mulaiLibur = hariLiburAtauAkhirPekan(row.tanggalMulai, libur);
    const selesaiLibur = hariLiburAtauAkhirPekan(row.tanggalSelesai, libur);
    if (!mulaiLibur && !selesaiLibur) return null;
    const tanggalMulai = mulaiLibur ? hariKerjaBerikutnya(row.tanggalMulai, libur) : row.tanggalMulai;
    let tanggalSelesai = selesaiLibur ? hariKerjaBerikutnya(row.tanggalSelesai, libur) : row.tanggalSelesai;
    if (parseDateSafe(tanggalSelesai) < parseDateSafe(tanggalMulai)) tanggalSelesai = tanggalMulai;
    return { id: row.id, namaTahap: row.namaTahap, dari: row.tanggalMulai + " s.d. " + row.tanggalSelesai, ke: tanggalMulai + " s.d. " + tanggalSelesai, tanggalMulai, tanggalSelesai };
  }).filter(Boolean);
}

function terapkanGeserLibur(state) {
  const preview = pratinjauGeserLibur(state);
  preview.forEach((item) => {
    const row = state.undangan.jadwalPengadaan.find((tahap) => tahap.id === item.id);
    if (!row) return;
    row.tanggalMulai = item.tanggalMulai;
    row.tanggalSelesai = item.tanggalSelesai;
  });
  salinJadwalKeKontrak(state);
  sinkronkanTanggalUndangan(state);
  return preview;
}

function salinJadwalKeKontrak(state) {
  if (!state.kontrak || !state.undangan) return;
  state.kontrak.jadwal = (state.undangan.jadwalPengadaan || []).filter((row) => row.tampilDiUndangan !== false).map((row) => ({
    tahap: row.namaTahap,
    mulai: row.tanggalMulai,
    selesai: row.tanggalSelesai,
    jam: [row.jamMulai, row.jamSelesai].filter(Boolean).join(" - ") + (row.jamMulai ? " WIB" : "")
  }));
}

function tahapJadwalPengadaan(state, id, pola) {
  const rows = (state.undangan && state.undangan.jadwalPengadaan) || [];
  return rows.find((row) => row.id === id) || rows.find((row) => pola.test(row.namaTahap || ""));
}

function isiTanggalTahap(row, tanggal) {
  if (!row || !tanggal) return;
  const lamaMulai = row.tanggalMulai;
  const lamaSelesai = row.tanggalSelesai || lamaMulai;
  row.tanggalMulai = tanggal;
  const mulaiLama = parseDateSafe(lamaMulai);
  const selesaiLama = parseDateSafe(lamaSelesai);
  if (mulaiLama && selesaiLama && selesaiLama > mulaiLama) {
    const hari = Math.round((selesaiLama.getTime() - mulaiLama.getTime()) / 86400000);
    row.tanggalSelesai = tambahHariUndangan(tanggal, hari);
  } else {
    row.tanggalSelesai = tanggal;
  }
}

function salinJamJadwalKeUndangan(state, idx) {
  if (!state.kontrak || !state.undangan) return;
  const terlihat = (state.undangan.jadwalPengadaan || []).filter((row) => row.tampilDiUndangan !== false);
  const tahap = terlihat[idx];
  const row = state.kontrak.jadwal && state.kontrak.jadwal[idx];
  if (!tahap || !row) return;
  const teks = String(row.jam || "").replace(/\s*WIB\s*$/i, "").trim();
  const parts = teks.split(/\s*[-–]\s*/).map((item) => item.trim()).filter(Boolean);
  tahap.jamMulai = parts[0] || "";
  tahap.jamSelesai = parts[1] || parts[0] || "";
}

function salinTanggalProsesKeJadwal(state) {
  if (!state || !state.kontrak) return;
  const nonTender = typeof paketProsesNonTender === "function" ? paketProsesNonTender(state.kontrak) : state.kontrak.mode === "SPK";
  if (nonTender && state.kontrak.tanggal) {
    if (!state.undangan || typeof state.undangan !== "object") state.undangan = defaultUndanganConfig();
    if (!Array.isArray(state.undangan.jadwalPengadaan) || !state.undangan.jadwalPengadaan.length) {
      state.undangan.jadwalPengadaan = defaultUndanganConfig().jadwalPengadaan.map((row) => ({ ...row }));
    }
    const t = state.kontrak.tanggal;
    isiTanggalTahap(tahapJadwalPengadaan(state, "tahap-undang", /undangan/i), t.undangan);
    isiTanggalTahap(tahapJadwalPengadaan(state, "tahap-masuk", /pemasukan/i), t.penawaran);
    isiTanggalTahap(tahapJadwalPengadaan(state, "tahap-evaluasi", /evaluasi/i), t.evaluasi || t.koreksi);
    isiTanggalTahap(tahapJadwalPengadaan(state, "tahap-nego", /negosiasi/i), t.negosiasi);
    isiTanggalTahap(tahapJadwalPengadaan(state, "tahap-bahp", /hasil pengadaan|bahp/i), state.sppbj && state.sppbj.tanggalBahp);
    isiTanggalTahap(tahapJadwalPengadaan(state, "tahap-spk", /spk|surat perintah kerja/i), t.spk || t.sppbj);
    if (t.undangan) state.undangan.tanggalUndangan = t.undangan;
    const pemasukan = tahapJadwalPengadaan(state, "tahap-masuk", /pemasukan/i);
    if (state.hps && pemasukan) state.hps.batasAkhirPemasukanPenawaran = pemasukan.tanggalSelesai || pemasukan.tanggalMulai;
  }
  salinJadwalKeKontrak(state);
}

function guardUndangan(state) {
  const data = bangunDataUndangan(state);
  const issues = [];
  const tahun = String(data.paket.tahunAnggaran || "");
  const undangan = parseDateSafe(data.dokumen.tanggalUndangan);
  if (data.jadwalPengadaan[0] && undangan && parseDateSafe(data.jadwalPengadaan[0].tanggalMulai) && undangan > parseDateSafe(data.jadwalPengadaan[0].tanggalMulai)) {
    issues.push({ level: "error", title: "Tanggal undangan melewati tahap pertama", detail: `${formatTanggalIndo(data.dokumen.tanggalUndangan)} setelah ${formatTanggalIndo(data.jadwalPengadaan[0].tanggalMulai)}` });
  }
  data.jadwalPengadaan.forEach((row, idx) => {
    if (tahun && ((row.tanggalMulai && !row.tanggalMulai.startsWith(tahun)) || (row.tanggalSelesai && !row.tanggalSelesai.startsWith(tahun)))) {
      issues.push({ level: "error", title: "Tanggal jadwal beda tahun anggaran", detail: `${row.namaTahap}: ${row.tanggalMulai} s.d. ${row.tanggalSelesai}` });
    }
    if (parseDateSafe(row.tanggalSelesai) && parseDateSafe(row.tanggalMulai) && parseDateSafe(row.tanggalSelesai) < parseDateSafe(row.tanggalMulai)) {
      issues.push({ level: "error", title: "Tanggal selesai mendahului tanggal mulai", detail: row.namaTahap });
    }
    if (idx > 0 && parseDateSafe(row.tanggalMulai) && parseDateSafe(data.jadwalPengadaan[idx - 1].tanggalMulai) && parseDateSafe(row.tanggalMulai) < parseDateSafe(data.jadwalPengadaan[idx - 1].tanggalMulai)) {
      issues.push({ level: "error", title: "Urutan jadwal mundur", detail: `${row.namaTahap} mulai sebelum ${data.jadwalPengadaan[idx - 1].namaTahap}` });
    }
    [...new Set([row.tanggalMulai, row.tanggalSelesai].filter(Boolean))].forEach((iso) => {
      if (!iso) return;
      if (hariLiburAtauAkhirPekan(iso, data.hariLiburNasional)) {
        const libur = (data.hariLiburNasional || []).find((item) => item.tanggal === iso);
        issues.push({ level: "warn", title: "Jadwal jatuh pada hari libur atau akhir pekan", detail: `${row.namaTahap}: ${hariIndo(iso)}, ${formatTanggalIndo(iso)}${libur ? " — " + libur.nama : ""}` });
      }
    });
  });
  if (hariLiburAtauAkhirPekan(data.dokumen.tanggalUndangan, data.hariLiburNasional)) {
    issues.push({ level: "warn", title: "Tanggal undangan jatuh pada hari libur atau akhir pekan", detail: `${hariIndo(data.dokumen.tanggalUndangan)}, ${formatTanggalIndo(data.dokumen.tanggalUndangan)}` });
  }
  for (let i = 0; i < data.jadwalPengadaan.length; i++) {
    for (let j = i + 1; j < data.jadwalPengadaan.length; j++) {
      const a = data.jadwalPengadaan[i];
      const b = data.jadwalPengadaan[j];
      if (a.tanggalMulai !== b.tanggalMulai) continue;
      const a1 = jamKeMenit(a.jamMulai);
      const a2 = jamKeMenit(a.jamSelesai);
      const b1 = jamKeMenit(b.jamMulai);
      const b2 = jamKeMenit(b.jamSelesai);
      if (a1 == null || a2 == null || b1 == null || b2 == null) continue;
      if (a1 < b2 && b1 < a2) {
        issues.push({ level: "warn", title: "Jam tahap bertabrakan", detail: `${a.namaTahap} dan ${b.namaTahap} pada ${formatTanggalIndo(a.tanggalMulai)}` });
      }
    }
  }
  const hpsDate = parseDateSafe(data.dokumen.tanggalHps);
  const batasDate = parseDateSafe(data.dokumen.batasAkhirPemasukan);
  const hariKerja = typeof hitungHariKerja === "function" ? hitungHariKerja(data.dokumen.tanggalHps, data.dokumen.batasAkhirPemasukan, data.hariLiburNasional) : 0;
  if ((hpsDate && batasDate && hpsDate > batasDate) || hariKerja > 28) {
    issues.push({ level: "error", title: "Penetapan HPS melewati batas 28 hari kerja", detail: "Penetapan HPS wajib paling lama 28 hari kerja sebelum batas akhir pemasukan penawaran" });
  }
  const html = renderUndangan(state);
  const hargaSatuan = (state.kontrak.items || []).some((it) => {
    const hs = Number(it.hargaHps) || 0;
    return hs > 0 && (html.includes(String(hs)) || html.includes(formatAngkaId(hs, true)));
  });
  const sumber = ((state.hps && state.hps.sumberReferensiHps) || []).some((row) => row.namaSumber && html.includes(row.namaSumber));
  if (hargaSatuan || sumber || /Kertas Kerja Referensi/.test(html)) {
    issues.push({ level: "error", title: "Undangan membocorkan rincian HPS", detail: "Surat undangan hanya boleh memuat total HPS, tanpa harga satuan atau kertas kerja sumber." });
  }
  if (/Pengelolaan Pendidikan Sekolah Dasar/.test(html)) {
    issues.push({ level: "error", title: "Identitas paket jadwal tidak sesuai", detail: "Lampiran jadwal masih memuat kegiatan lama." });
  }
  return issues;
}

function identitasUndangan(data) {
  const baris = (label, value) => `<div class="ka-meta"><div>${label}</div><div>:</div><div>${value}</div></div>`;
  return `<div class="ka-id">
    ${baris("Kode RUP", escapeHtml(data.paket.kodeRup || "-"))}
    ${baris("Kegiatan", escapeHtml(data.paket.kegiatan))}
    ${baris("Sub Kegiatan", escapeHtml(data.paket.subKegiatan))}
    ${baris("Kode Rekening / Pekerjaan", escapeHtml(data.paket.kodeRekening) + " / " + escapeHtml(data.paket.namaPaket))}
    ${baris("Uraian Paket / Objek", escapeHtml(data.paket.objekPekerjaan))}
    ${baris("Metode Pengadaan", escapeHtml(data.dokumen.metodePengadaan))}
    ${baris("Tahun Anggaran / Sumber Dana", escapeHtml(data.paket.tahunAnggaran) + " / " + escapeHtml(data.paket.sumberDana))}
    ${baris("Lokasi", escapeHtml(data.paket.lokasi))}
    ${baris("Nilai Total HPS", `<strong>Rp${formatAngkaId(data.hasilHps.totalHps, true)}</strong><br/><em>${escapeHtml(terbilangRupiah(data.hasilHps.totalHps))}</em>`)}
  </div>`;
}

function renderGanttUndangan(data) {
  const kolom = rentangGanttUndangan(data);
  const head = kolom.map((iso) => {
    const libur = hariLiburAtauAkhirPekan(iso, data.hariLiburNasional);
    return `<th class="${libur ? "gantt-libur" : ""}">${escapeHtml(iso.slice(8))}<br/>${escapeHtml(hariIndo(iso).slice(0, 3))}</th>`;
  }).join("");
  const body = data.jadwalPengadaan.map((row) => {
    const cells = kolom.map((iso) => {
      const aktif = iso >= row.tanggalMulai && iso <= row.tanggalSelesai;
      const libur = hariLiburAtauAkhirPekan(iso, data.hariLiburNasional);
      return `<td class="${libur ? "gantt-libur" : ""} ${aktif ? "gantt-aktif" : ""}"></td>`;
    }).join("");
    return `<tr><td>${escapeHtml(row.namaTahap)}</td>${cells}</tr>`;
  }).join("");
  return `<section class="undangan-gantt">
    ${kopKoreksi(data)}
    <h3 class="ka-title">LAMPIRAN JADWAL PENGADAAN</h3>
    <p class="ka-nomor">Undangan Nomor ${escapeHtml(data.dokumen.nomorUndangan)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalUndangan))}</p>
    ${identitasUndangan(data)}
    <table class="ka-table gantt-table">
      <thead><tr><th>Tahap</th>${head}</tr></thead>
      <tbody>${body}</tbody>
    </table>
    <p class="undangan-ket">Arsir abu-abu menandai Sabtu, Minggu, atau hari libur nasional. Batang gelap menandai hari pelaksanaan tahap.</p>
  </section>`;
}

function renderUndangan(state) {
  const data = bangunDataUndangan(state);
  const kota = kotaDariPemda(data.instansi.pemda);
  const jadwal = data.jadwalPengadaan.filter((row) => row.tampilDiUndangan).map((row, idx) => `<tr>
    <td class="c">${idx + 1}</td>
    <td>${escapeHtml(row.namaTahap)}</td>
    <td class="c">${escapeHtml(formatTanggalIndo(row.tanggalMulai))}${row.tanggalSelesai && row.tanggalSelesai !== row.tanggalMulai ? " s.d. " + escapeHtml(formatTanggalIndo(row.tanggalSelesai)) : ""}</td>
    <td class="c">${escapeHtml([row.jamMulai, row.jamSelesai].filter(Boolean).join(" – "))}${row.jamMulai ? " WIB" : ""}</td>
  </tr>`).join("");
  const gantt = data.dokumen.tampilkanLampiranJadwalGantt ? renderGanttUndangan(data) : "";
  return `<div class="undangan-doc" id="print-area-undangan" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    <section class="undangan-halaman">
      ${kopKoreksi(data)}
      <div class="sppbj-head">
        <div class="sppbj-meta">
          <div>Nomor</div><div>:</div><div>${escapeHtml(data.dokumen.nomorUndangan || "-")}</div>
          <div>Lampiran</div><div>:</div><div>${escapeHtml(data.dokumen.lampiranUndangan)}</div>
          <div>Perihal</div><div>:</div><div>Undangan Pengadaan Langsung</div>
        </div>
        <div class="sppbj-date">${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalUndangan))}</div>
      </div>
      <p class="ka-p">Kepada Yth.<br/>${escapeHtml(data.penyedia.nama)}<br/>${escapeHtml(data.penyedia.alamat)}<br/>di tempat</p>
      <p class="ka-p">Dengan hormat,</p>
      <p class="ka-p">Dengan ini kami mengundang Saudara untuk mengikuti Pengadaan Langsung paket pekerjaan berikut dan memasukkan dokumen penawaran sesuai jadwal pada surat ini.</p>
      ${identitasUndangan(data)}
      <table class="ka-table">
        <thead><tr><th>No</th><th>Tahap</th><th>Tanggal</th><th>Waktu</th></tr></thead>
        <tbody>${jadwal}</tbody>
      </table>
      <p class="ka-p">Nilai total HPS tersebut bersifat terbuka, sedangkan rincian harga satuan HPS tidak dilampirkan pada undangan ini. Dokumen pengadaan dan daftar kuantitas tanpa harga disampaikan sebagai lampiran.</p>
      <p class="ka-p">Informasi lebih lanjut dapat menghubungi layanan pengadaan di ${escapeHtml(data.dokumen.teleponLayananPengadaan)}.</p>
      <div class="undangan-ttd">
        <div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalUndangan))}</div>
        <div>${escapeHtml(data.pejabatPengadaan.jabatan || "Pejabat Pengadaan Barang/Jasa")}</div>
        <div>${escapeHtml(data.instansi.namaOpd)}</div>
        <div class="undangan-ttd-space"></div>
        <div class="undangan-nama">${escapeHtml(data.pejabatPengadaan.nama)}</div>
        <div>NIP. ${escapeHtml(data.pejabatPengadaan.nip || "-")}</div>
      </div>
    </section>
    ${gantt}
  </div>`;
}

function renderUndanganToolbar(state) {
  const cfg = state.undangan || defaultUndanganConfig();
  const preview = pratinjauGeserLibur(state);
  const tanggalIkutPaket = typeof paketProsesNonTender === "function" ? paketProsesNonTender(state.kontrak) : true;
  const rows = (cfg.jadwalPengadaan || []).map((row, idx) => `<div class="item-card">
    <div class="field"><label>Tahap</label><input data-path="undangan.jadwalPengadaan.${idx}.namaTahap" value="${escapeHtml(row.namaTahap || "")}" /></div>
    <div class="grid grid-4">
      <div class="field"><label>Mulai</label><input ${tanggalIkutPaket ? "" : `data-path="undangan.jadwalPengadaan.${idx}.tanggalMulai"`} type="date" value="${escapeHtml(row.tanggalMulai || "")}" ${tanggalIkutPaket ? "readonly" : ""} /></div>
      <div class="field"><label>Selesai</label><input ${tanggalIkutPaket ? "" : `data-path="undangan.jadwalPengadaan.${idx}.tanggalSelesai"`} type="date" value="${escapeHtml(row.tanggalSelesai || "")}" ${tanggalIkutPaket ? "readonly" : ""} /></div>
      <div class="field"><label>Jam mulai</label><input data-path="undangan.jadwalPengadaan.${idx}.jamMulai" value="${escapeHtml(row.jamMulai || "")}" /></div>
      <div class="field"><label>Jam selesai</label><input data-path="undangan.jadwalPengadaan.${idx}.jamSelesai" value="${escapeHtml(row.jamSelesai || "")}" /></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="undangan.jadwalPengadaan.${idx}.tampilDiUndangan" ${row.tampilDiUndangan !== false ? "checked" : ""}/> Tampilkan di tabel undangan</label>
  </div>`).join("");
  return `<div class="card no-print ka-tools">
    <p class="muted">${tanggalIkutPaket ? "Nomor, tanggal undangan, dan tanggal jadwal mengikuti Input Paket. Jam dan nama tahap tetap dapat diubah di sini." : "Nomor dan tanggal undangan mengikuti Input Paket."}</p>
    <div class="grid grid-4">
      <div class="field"><label>Nomor undangan</label><input value="${escapeHtml(state.kontrak.nomor.undangan || "")}" readonly /></div>
      <div class="field"><label>Tanggal undangan</label><input type="date" value="${escapeHtml(state.kontrak.tanggal.undangan || "")}" readonly /></div>
      <div class="field"><label>Lampiran</label><input data-path="undangan.lampiranUndangan" value="${escapeHtml(cfg.lampiranUndangan || "")}" /></div>
      <div class="field"><label>Telepon layanan</label><input data-path="undangan.teleponLayananPengadaan" value="${escapeHtml(cfg.teleponLayananPengadaan || "")}" /></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="undangan.ukuranKertas"><option value="A4" ${cfg.ukuranKertas !== "F4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="undangan.tampilkanLampiranJadwalGantt" ${cfg.tampilkanLampiranJadwalGantt ? "checked" : ""}/> Sertakan halaman jadwal Gantt</label>
    <div class="row-actions">
      ${tanggalIkutPaket ? "" : `<button type="button" class="btn" id="btn-undangan-sinkron">Sinkronkan Tanggal ke Semua Modul</button>`}
      <button type="button" class="btn" id="btn-undangan-geser">Geser Tahap Libur ke Hari Kerja Berikutnya</button>
    </div>
    ${preview.length ? `<p class="muted">Pratinjau geser: ${preview.map((item) => escapeHtml(item.namaTahap + " " + item.dari + " → " + item.ke)).join("; ")}</p>` : ""}
    <h3>Jadwal pengadaan</h3>
    ${rows}
  </div>`;
}

function renderUndanganGuardPanel(state) {
  const issues = guardUndangan(state);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan undangan</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan undangan</strong></div>`}
  </div>`;
}

function applyUndanganPrintPage(state) {
  const cfg = (state && state.undangan) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4 portrait";
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1.2cm 1.2cm 1.5cm 1.5cm; } }`;
}

function undanganPaperClass(state) {
  const cfg = state.undangan || {};
  return ("paper-ka " + (cfg.ukuranKertas === "F4" ? "paper-f4" : "paper-a4-doc")).trim();
}
