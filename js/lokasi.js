function defaultLokasiSerahTerima(state) {
  const opd = (state && state.opd) || {};
  const alamat = opd.alamat || "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam";
  return [{
    id: "lok-1",
    nama: "Kantor Dinas Pendidikan Kota Batam",
    alamat
  }];
}

function rapikanLokasiRow(row, idx) {
  const nama = String((row && row.nama) || "").trim();
  const alamat = String((row && (row.alamat || row.nama)) || "").trim();
  return {
    id: (row && row.id) || ("lok-" + (idx + 1) + "-" + Date.now()),
    nama,
    alamat
  };
}

function daftarLokasiDariTeks(teks) {
  const nilai = String(teks || "").trim();
  if (!nilai) return [];
  return nilai.split(/\s*;\s*|\n+/).map((bagian, idx) => rapikanLokasiRow({ nama: bagian, alamat: bagian }, idx)).filter((row) => row.nama || row.alamat);
}

function teksLokasiRow(row) {
  if (!row) return "";
  const nama = String(row.nama || "").trim();
  const alamat = String(row.alamat || "").trim();
  if (nama && alamat && nama !== alamat) return nama + ", " + alamat;
  return nama || alamat;
}

function ringkasLokasiSerahTerima(list) {
  return (list || []).map(teksLokasiRow).filter(Boolean).join("; ");
}

function queryPetaLokasi(row) {
  const teks = teksLokasiRow(row);
  if (!teks) return "";
  return teks;
}

function urlGoogleMaps(rowOrText) {
  const q = typeof rowOrText === "string" ? String(rowOrText || "").trim() : queryPetaLokasi(rowOrText);
  if (!q) return "";
  if (/^https:\/\/((www|maps)\.)?google\.[^/\s]+\/maps/i.test(q) || /^https:\/\/maps\.app\.goo\.gl\//i.test(q)) return q;
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
}

function urlEmbedGoogleMaps(rowOrText) {
  const q = typeof rowOrText === "string" ? String(rowOrText || "").trim() : queryPetaLokasi(rowOrText);
  if (!q) return "";
  return "https://maps.google.com/maps?q=" + encodeURIComponent(q) + "&z=16&output=embed";
}

function tautanGoogleMaps(rowOrText, label) {
  const url = urlGoogleMaps(rowOrText);
  if (!url) return "";
  return `<a class="maps-link no-print" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label || "Buka Google Maps")}</a>`;
}

function pastikanDaftarLokasi(list, fallbackTeks, state) {
  if (Array.isArray(list) && list.length) return list.map(rapikanLokasiRow);
  let rows = daftarLokasiDariTeks(fallbackTeks);
  if (!rows.length) rows = defaultLokasiSerahTerima(state);
  return rows;
}

function paketUntukKontrakPencairan(state, contract) {
  if (!state || !contract || contract.sourceType !== "INTERNAL") return null;
  return (state.paketList || []).find((row) => row && (row.id === contract.internalContractId || contract.id === "uc-" + row.id)) || null;
}

function daftarLokasiPaket(state, paket) {
  if (!paket || !paket.kontrak) return [];
  paket.kontrak.lokasiSerahTerimaList = pastikanDaftarLokasi(paket.kontrak.lokasiSerahTerimaList, paket.kontrak.lokasi || "", state);
  return paket.kontrak.lokasiSerahTerimaList.map((row) => ({ ...row }));
}

function sinkronLokasiInternal(state) {
  if (!state) return state;
  (state.paketList || []).forEach((paket) => {
    if (!paket || !paket.kontrak) return;
    paket.kontrak.lokasiSerahTerimaList = pastikanDaftarLokasi(paket.kontrak.lokasiSerahTerimaList, paket.kontrak.lokasi || "", state);
  });
  (state.unifiedContracts || []).forEach((contract) => {
    const paket = paketUntukKontrakPencairan(state, contract);
    if (!paket) return;
    contract.lokasiSerahTerimaList = daftarLokasiPaket(state, paket);
    if (paket.kontrak.lokasi) contract.lokasi = paket.kontrak.lokasi;
  });
  return state;
}

function ensureLokasiSerahTerima(state) {
  if (!state || !state.kontrak) return state;
  const meta = state.kontrakCetak && state.kontrakCetak.epurchasingMeta;
  const fallback = (meta && meta.lokasiSerahTerima) || state.kontrak.lokasi || "";
  state.kontrak.lokasiSerahTerimaList = pastikanDaftarLokasi(state.kontrak.lokasiSerahTerimaList, fallback, state);
  if (meta) {
    meta.lokasiSerahTerimaList = state.kontrak.lokasiSerahTerimaList;
    meta.lokasiSerahTerima = ringkasLokasiSerahTerima(state.kontrak.lokasiSerahTerimaList);
  }
  (state.paketList || []).forEach((paket) => {
    if (!paket || !paket.kontrak || paket.kontrak === state.kontrak) return;
    paket.kontrak.lokasiSerahTerimaList = pastikanDaftarLokasi(paket.kontrak.lokasiSerahTerimaList, paket.kontrak.lokasi || "", state);
  });
  sinkronLokasiInternal(state);
  return state;
}

function daftarLokasiKontrak(state) {
  ensureLokasiSerahTerima(state);
  return (state.kontrak && state.kontrak.lokasiSerahTerimaList) || defaultLokasiSerahTerima(state);
}

function pencairanLokasiTerkunci(disb) {
  return Boolean(disb && ["TTD_TERUPLOAD", "INPUT_SIPD_RI", "SUDAH_DIBAYAR", "DIARSIPKAN"].includes(disb.status));
}

function daftarLokasiPencairan(state, contract, disb) {
  const meta = (disb && disb.dokumenMeta) || {};
  const ikutKontrak = contract && contract.sourceType === "INTERNAL" && !meta.lokasiSerahTerimaDisesuaikan && !pencairanLokasiTerkunci(disb);
  if (ikutKontrak && state) {
    const paket = paketUntukKontrakPencairan(state, contract);
    if (paket && paket.kontrak && Array.isArray(paket.kontrak.lokasiSerahTerimaList) && paket.kontrak.lokasiSerahTerimaList.length) {
      return paket.kontrak.lokasiSerahTerimaList.map(rapikanLokasiRow);
    }
    if (state.kontrak) return daftarLokasiKontrak(state);
  }
  if (Array.isArray(meta.lokasiSerahTerimaList) && meta.lokasiSerahTerimaList.length) {
    return meta.lokasiSerahTerimaList.map(rapikanLokasiRow);
  }
  if (contract && Array.isArray(contract.lokasiSerahTerimaList) && contract.lokasiSerahTerimaList.length) {
    return contract.lokasiSerahTerimaList.map(rapikanLokasiRow);
  }
  if (state && state.kontrak && contract && contract.sourceType === "INTERNAL") return daftarLokasiKontrak(state);
  return pastikanDaftarLokasi([], (contract && (contract.lokasiSerahTerima || contract.lokasi)) || meta.lokasiPemeriksaan || "", state);
}

function salinLokasiKePencairan(state, contract, disb) {
  const meta = disb && disb.dokumenMeta ? disb.dokumenMeta : disb;
  if (!meta) return meta;
  meta.lokasiSerahTerimaList = daftarLokasiPencairan(state, contract, disb && disb.dokumenMeta ? disb : { dokumenMeta: meta }).map((row) => ({ ...row }));
  if (!meta.lokasiPemeriksaan) meta.lokasiPemeriksaan = ringkasLokasiSerahTerima(meta.lokasiSerahTerimaList) || "Kota Batam";
  return meta;
}

function htmlLokasiSerahTerimaCetak(list) {
  const rows = (list || []).map(rapikanLokasiRow).filter((row) => teksLokasiRow(row));
  if (!rows.length) return escapeHtml("Kota Batam");
  if (rows.length === 1) return escapeHtml(teksLokasiRow(rows[0]));
  return `<ol class="lokasi-cetak">${rows.map((row) => `<li>${escapeHtml(teksLokasiRow(row))}</li>`).join("")}</ol>`;
}

function kalimatLokasiSerahTerima(list) {
  const rows = (list || []).map(rapikanLokasiRow).filter((row) => teksLokasiRow(row));
  if (!rows.length) return "Kota Batam";
  if (rows.length === 1) return teksLokasiRow(rows[0]);
  return rows.map((row, idx) => (idx + 1) + ") " + teksLokasiRow(row)).join("; ");
}

function renderEditorLokasi(list, opsi) {
  const rows = (list && list.length) ? list : defaultLokasiSerahTerima();
  const prefix = (opsi && opsi.prefix) || "lokasi";
  const judul = (opsi && opsi.judul) || "Lokasi serah terima";
  const ket = (opsi && opsi.ket) || "Satu paket dapat diserahkan di lebih dari satu lokasi, misalnya kantor dinas dan beberapa sekolah.";
  const peta = rows.find((row) => queryPetaLokasi(row));
  const embed = peta ? urlEmbedGoogleMaps(peta) : "";
  const bungkus = opsi && opsi.dalamKartu ? "lokasi-editor lokasi-editor-dalam no-print" : "card lokasi-editor no-print";
  return `<div class="${bungkus}">
    <h3>${escapeHtml(judul)}</h3>
    <p class="muted">${escapeHtml(ket)}</p>
    ${rows.map((row, idx) => `<div class="lokasi-row item-card">
      <div class="grid grid-2">
        <div class="field"><label>Nama lokasi ${idx + 1}</label><input data-${prefix}-idx="${idx}" data-${prefix}-field="nama" value="${escapeHtml(row.nama || "")}" /></div>
        <div class="field"><label>Alamat atau tautan Google Maps</label><input data-${prefix}-idx="${idx}" data-${prefix}-field="alamat" value="${escapeHtml(row.alamat || "")}" /></div>
      </div>
      <div class="row-actions">
        ${tautanGoogleMaps(row)}
        ${rows.length > 1 ? `<button type="button" class="btn btn-small btn-danger" data-${prefix}-hapus="${idx}">Hapus lokasi</button>` : ""}
      </div>
    </div>`).join("")}
    <button type="button" class="btn" data-${prefix}-tambah>Tambah lokasi serah terima</button>
    ${embed ? `<iframe class="maps-embed" title="Peta lokasi serah terima" src="${escapeHtml(embed)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>` : ""}
  </div>`;
}

function renderEditorLokasiKontrak(state, opsi) {
  return renderEditorLokasi(daftarLokasiKontrak(state), Object.assign({
    prefix: "lokasi",
    ket: "Lokasi serah terima dapat ditambah lebih dari satu. Daftar ini ikut masuk ke pencairan paket yang sama."
  }, opsi || {}));
}

function renderEditorLokasiPencairan(state, contract, disb) {
  const meta = (disb && disb.dokumenMeta) || {};
  const ikutPaket = contract && contract.sourceType === "INTERNAL" && !meta.lokasiSerahTerimaDisesuaikan && !pencairanLokasiTerkunci(disb);
  return renderEditorLokasi(daftarLokasiPencairan(state, contract, disb), {
    prefix: "cair-lokasi",
    ket: ikutPaket
      ? "Lokasi ini mengikuti identitas paket dan boleh lebih dari satu. Perubahan di identitas paket ikut masuk ke pencairan ini."
      : "Lokasi serah terima transaksi ini dapat berbeda dari identitas paket dan boleh lebih dari satu."
  });
}

function ubahLokasiList(list, idx, field, value) {
  const rows = (list || []).map(rapikanLokasiRow);
  if (!rows[idx]) return rows;
  rows[idx][field] = value;
  if (field === "alamat" && !rows[idx].nama) rows[idx].nama = value;
  return rows;
}

function tambahLokasiList(list) {
  const rows = (list || []).map(rapikanLokasiRow);
  rows.push({ id: "lok-" + Date.now(), nama: "", alamat: "" });
  return rows;
}

function hapusLokasiList(list, idx) {
  const rows = (list || []).map(rapikanLokasiRow);
  if (rows.length <= 1) return rows;
  rows.splice(idx, 1);
  return rows;
}

function segarkanTautanLokasi(input) {
  const row = input && input.closest(".lokasi-row");
  if (!row) return;
  const nama = (row.querySelector("[data-lokasi-field='nama'], [data-cair-lokasi-field='nama']") || {}).value || "";
  const alamat = (row.querySelector("[data-lokasi-field='alamat'], [data-cair-lokasi-field='alamat']") || {}).value || "";
  const link = row.querySelector(".maps-link");
  const url = urlGoogleMaps({ nama, alamat });
  if (link && url) link.href = url;
  const editor = input.closest(".lokasi-editor");
  const embed = editor && editor.querySelector(".maps-embed");
  const embedUrl = urlEmbedGoogleMaps({ nama, alamat });
  if (embed && embedUrl) embed.src = embedUrl;
}

function handleLokasiInput(t, state) {
  if (!t || t.dataset.lokasiIdx === undefined) return false;
  ensureLokasiSerahTerima(state);
  const idx = Number(t.dataset.lokasiIdx);
  const field = t.dataset.lokasiField;
  if (!["nama", "alamat"].includes(field)) return false;
  state.kontrak.lokasiSerahTerimaList = ubahLokasiList(state.kontrak.lokasiSerahTerimaList, idx, field, t.value);
  ensureLokasiSerahTerima(state);
  sinkronLokasiInternal(state);
  return true;
}

function handleLokasiClick(e, state) {
  if (e.target.closest("[data-lokasi-tambah]")) {
    ensureLokasiSerahTerima(state);
    state.kontrak.lokasiSerahTerimaList = tambahLokasiList(state.kontrak.lokasiSerahTerimaList);
    ensureLokasiSerahTerima(state);
    sinkronLokasiInternal(state);
    return true;
  }
  const hapus = e.target.closest("[data-lokasi-hapus]");
  if (hapus) {
    ensureLokasiSerahTerima(state);
    state.kontrak.lokasiSerahTerimaList = hapusLokasiList(state.kontrak.lokasiSerahTerimaList, Number(hapus.dataset.lokasiHapus));
    ensureLokasiSerahTerima(state);
    sinkronLokasiInternal(state);
    return true;
  }
  return false;
}

function handleLokasiPencairanInput(t, state) {
  if (!t || t.dataset.cairLokasiIdx === undefined) return false;
  const disb = typeof disbursementById === "function" ? disbursementById(state, state.ui.cairDetailId) : null;
  if (!disb) return false;
  if (!disb.dokumenMeta) disb.dokumenMeta = {};
  const contract = typeof kontrakById === "function" ? kontrakById(state, disb.contractId) : null;
  disb.dokumenMeta.lokasiSerahTerimaList = daftarLokasiPencairan(state, contract, disb);
  const idx = Number(t.dataset.cairLokasiIdx);
  const field = t.dataset.cairLokasiField;
  if (!["nama", "alamat"].includes(field)) return false;
  disb.dokumenMeta.lokasiSerahTerimaList = ubahLokasiList(disb.dokumenMeta.lokasiSerahTerimaList, idx, field, t.value);
  disb.dokumenMeta.lokasiSerahTerimaDisesuaikan = true;
  return true;
}

function handleLokasiPencairanClick(e, state) {
  const disb = typeof disbursementById === "function" ? disbursementById(state, state.ui.cairDetailId) : null;
  if (!disb) return false;
  if (!disb.dokumenMeta) disb.dokumenMeta = {};
  const contract = typeof kontrakById === "function" ? kontrakById(state, disb.contractId) : null;
  if (e.target.closest("[data-cair-lokasi-tambah]")) {
    disb.dokumenMeta.lokasiSerahTerimaList = tambahLokasiList(daftarLokasiPencairan(state, contract, disb));
    disb.dokumenMeta.lokasiSerahTerimaDisesuaikan = true;
    return true;
  }
  const hapus = e.target.closest("[data-cair-lokasi-hapus]");
  if (hapus) {
    disb.dokumenMeta.lokasiSerahTerimaList = hapusLokasiList(daftarLokasiPencairan(state, contract, disb), Number(hapus.dataset.cairLokasiHapus));
    disb.dokumenMeta.lokasiSerahTerimaDisesuaikan = true;
    return true;
  }
  return false;
}
