/**
 * SIPADU Akademik FKIP UHO v8.1
 * Google Apps Script: layanan data. Tampilan ada di Index.html dan di GitHub Pages.
 *
 * PEMASANGAN: jalankan setupSipadu() satu kali dari editor, lalu lihat Log eksekusi.
 */
const APP = Object.freeze({
  NAME: 'SIPADU Akademik',
  TZ: 'Asia/Makassar',
  DAY: 86400000,
  UP_CHUNK: 5 * 1024 * 1024,      // kelipatan 256 KB, syarat unggah bertahap Google Drive
  DOWN_CHUNK: 6 * 1024 * 1024,
  MAX_UPLOAD: 200 * 1024 * 1024,
  MAIL_LIMIT: 18 * 1024 * 1024,
  HASH_ROUNDS: 300,
  JENIS: ['SK', 'Peraturan', 'Pedoman', 'Kalender Akademik', 'Kurikulum', 'RPS', 'Jadwal', 'Surat Tugas', 'Surat', 'Berita Acara',
    'Rekap Data', 'Laporan', 'Survei', 'Akreditasi', 'Penjaminan Mutu', 'Kerja Sama', 'Rencana dan Road Map', 'Formulir', 'Sertifikat', 'Notulen', 'Lainnya'],
  UNIT: ['FKIP', 'PPKn', 'PGSD', 'PG PAUD', 'Pendidikan Bahasa Indonesia', 'Pendidikan Bahasa Inggris', 'Pendidikan Matematika',
    'Pendidikan Fisika', 'Pendidikan Kimia', 'Pendidikan Biologi', 'Pendidikan Geografi', 'Pendidikan Sejarah', 'Pendidikan Ekonomi',
    'Pendidikan Jasmani', 'Bimbingan dan Konseling', 'Universitas', 'Unit Lainnya']
});

/** Struktur folder arsip yang dibuat otomatis. Setiap folder dipasangkan dengan jenis dokumen yang disimpan di dalamnya. */
const STRUKTUR = Object.freeze({
  '01 Akademik': { 'SK': 'SK', 'Surat Tugas': 'Surat Tugas', 'Kalender Akademik': 'Kalender Akademik', 'Kurikulum': 'Kurikulum', 'RPS': 'RPS', 'Jadwal': 'Jadwal',
    'Pedoman': 'Pedoman', 'Peraturan': 'Peraturan', 'Rekap Data': 'Rekap Data', 'Laporan': 'Laporan' },
  '02 Akreditasi': { 'Dokumen Akreditasi': 'Akreditasi', 'Sertifikat': 'Sertifikat' },
  '03 Data Fakultas': { 'Rencana dan Road Map': 'Rencana dan Road Map', 'Kerja Sama': 'Kerja Sama', 'Struktur Organisasi': '', 'Dosen dan Tenaga Kependidikan': '' },
  '04 Survei dan Mutu': { 'Survei': 'Survei', 'Penjaminan Mutu': 'Penjaminan Mutu' },
  '05 Persuratan': { 'Surat': 'Surat', 'Berita Acara': 'Berita Acara', 'Notulen': 'Notulen', 'Formulir': 'Formulir' },
  '99 Belum Dikelompokkan': {}
});

const COLS = Object.freeze({
  DOKUMEN: ['id', 'judul', 'jenis', 'tahun', 'semester', 'unit', 'kunci', 'catatan', 'akses', 'status', 'nama', 'mime', 'ukuran',
    'url', 'folder', 'sumber', 'terbuka', 'pin', 'kirim', 'manual', 'diubah', 'dicatat'],
  SUMBER: ['id', 'nama', 'url', 'akses', 'sinkron', 'jumlah'],
  PAKET: ['id', 'nama', 'dokumen', 'diubah'],
  KIRIMAN: ['kode', 'judul', 'penerima', 'pesan', 'dokumen', 'dibuat', 'sampai', 'status', 'dibuka', 'terakhir'],
  PERMINTAAN: ['kode', 'nama', 'asal', 'kontak', 'isi', 'dibuat', 'status', 'kiriman', 'catatan'],
  AKTIVITAS: ['waktu', 'pelaku', 'tindakan', 'rujukan', 'keterangan']
});

/* ------------------------------------------------------------------ */
/* Pintu masuk                                                        */
/* ------------------------------------------------------------------ */

function doGet(e) {
  const kode = String(e && e.parameter && e.parameter.k || '');
  const t = HtmlService.createTemplateFromFile('Index');
  t.boot = JSON.stringify({ gas: true, share: /^[A-Za-z0-9]{24}$/.test(kode) ? kode : '', page: e && e.parameter && e.parameter.p === 'minta' ? 'minta' : '' });
  return t.evaluate().setTitle('SIPADU Akademik FKIP UHO')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Dipakai tampilan di GitHub Pages. */
function doPost(e) {
  let out;
  try { out = api(JSON.parse(e.postData.contents)); }
  catch (err) { out = { ok: false, error: 'Permintaan tidak dapat dibaca.' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

const PUBLIC_API = { portal: portal_, askSend: askSend_, askCheck: askCheck_, login: login_, shareOpen: shareOpen_, shareChunk: shareChunk_ };
const USER_API = { boot: boot_, logout: logout_, chunk: chunk_, inside: inside_ };
const ADMIN_API = { saveDoc: saveDoc_, setMany: setMany_, pin: pin_, addLink: addLink_, addSource: addSource_, removeSource: removeSource_,
  sync: syncNow_, uploadStart: uploadStart_, uploadChunk: uploadChunk_, savePack: savePack_, deletePack: deletePack_,
  shareCreate: shareCreate_, shareList: shareList_, shareRevoke: shareRevoke_, email: email_, account: account_, settings: settings_, askList: askList_, askClose: askClose_, importV7: importV7_ };

/** Satu pintu untuk google.script.run maupun fetch. */
function api(req) {
  let session = null;
  try {
    req = req || {};
    const name = String(req.fn || ''), args = req.args || {};
    const has = o => Object.prototype.hasOwnProperty.call(o, name);
    if (has(PUBLIC_API)) return { ok: true, data: PUBLIC_API[name](args) };
    if (!has(USER_API) && !has(ADMIN_API)) fail_('Perintah tidak dikenali. Perbarui berkas aplikasi.');
    session = session_(req.token);
    if (has(ADMIN_API) && session.role !== 'admin') fail_('Tindakan ini hanya untuk pengelola.');
    return { ok: true, data: (USER_API[name] || ADMIN_API[name])(args, session, req.token) };
  } catch (err) {
    if (err && err.friendly) return { ok: false, error: err.message, code: err.code || '' };
    console.error(err && err.stack || err);
    return { ok: false, error: session && session.role === 'admin' ? 'Kendala layanan: ' + String(err && err.message || err) : 'Layanan sedang terkendala. Coba beberapa saat lagi.' };
  }
}

function fail_(message, code) { const e = new Error(message); e.friendly = true; e.code = code; throw e; }

/* ------------------------------------------------------------------ */
/* Pemasangan dan pemulihan (dijalankan dari editor)                   */
/* ------------------------------------------------------------------ */

function setupSipadu() {
  const p = props_();
  if (!p.getProperty('DB_ID')) {
    const ss = SpreadsheetApp.create('SIPADU AKADEMIK FKIP - DATABASE');
    Object.keys(COLS).forEach((name, i) => {
      const s = i === 0 ? ss.getSheets()[0].setName(name) : ss.insertSheet(name);
      s.getRange(1, 1, s.getMaxRows(), COLS[name].length).setNumberFormat('@');
      s.getRange(1, 1, 1, COLS[name].length).setValues([COLS[name]]).setFontWeight('bold').setBackground('#0d2a4a').setFontColor('#ffffff');
      s.setFrozenRows(1);
    });
    const folder = DriveApp.createFolder('ARSIP AKADEMIK FKIP UHO');
    p.setProperties({ DB_ID: ss.getId(), UPLOAD_ID: folder.getId(), IDX: '1' });
    append_('SUMBER', [{ id: folder.getId(), nama: folder.getName(), url: folder.getUrl(), akses: 'INTERNAL', sinkron: '', jumlah: '0' }]);
    const admin = newAccount_('admin'), viewer = newAccount_('viewer');
    Logger.log('PENGELOLA  username: %s  password: %s', admin.username, admin.password);
    Logger.log('PENELUSUR  username: %s  password: %s', viewer.username, viewer.password);
    Logger.log('Catat lalu ganti melalui menu Kelola > Akun.');
    if (p.getProperty('FKIP_DB_ID')) Logger.log('Arsip SIPADU 7 dipindahkan: %s', importV7_({ url: p.getProperty('FKIP_DB_ID') }).added);
  }
  buatFolderArsip();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncDaily').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncDaily').timeBased().everyDays(1).atHour(5).create();
  Logger.log('Siap. Basis data: https://docs.google.com/spreadsheets/d/%s', p.getProperty('DB_ID'));
}

/** Aman dijalankan berulang: hanya membuat folder yang belum ada. */
function buatFolderArsip() {
  const root = props_().getProperty('UPLOAD_ID');
  Object.keys(STRUKTUR).forEach(top => {
    const id = childFolder_(root, top);
    Object.keys(STRUKTUR[top]).forEach(name => childFolder_(id, name));
  });
  Logger.log('Folder arsip: https://drive.google.com/drive/folders/%s', root);
}
/** Folder tujuan unggahan menurut jenis dokumen. */
function folderFor_(jenis) {
  const top = Object.keys(STRUKTUR).find(t => Object.keys(STRUKTUR[t]).some(n => STRUKTUR[t][n] === jenis));
  return top ? [top, Object.keys(STRUKTUR[top]).find(n => STRUKTUR[top][n] === jenis)] : ['99 Belum Dikelompokkan'];
}

/** Lupa password pengelola: jalankan dari editor. */
function resetPengelola() {
  const a = newAccount_('admin');
  Logger.log('PENGELOLA  username: %s  password: %s', a.username, a.password);
}

function syncDaily() { runSync_('jadwal harian'); }

/* ------------------------------------------------------------------ */
/* Penyimpanan                                                        */
/* ------------------------------------------------------------------ */

function props_() { return PropertiesService.getScriptProperties(); }
function now_() { return Utilities.formatDate(new Date(), APP.TZ, 'yyyy-MM-dd HH:mm:ss'); }
function text_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max || 300); }
function note_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 1500); }
function random_(n) {
  let s = '';
  while (s.length < n) s += Utilities.getUuid().replace(/-/g, '').replace(/^(.{12}).(.{3}).(.*)$/, '$1$2$3'); // buang digit tetap UUID
  return s.slice(0, n);
}

function book_() {
  const id = props_().getProperty('DB_ID');
  if (!id) fail_('Aplikasi belum disiapkan. Jalankan setupSipadu() dari editor Apps Script.');
  return SpreadsheetApp.openById(id);
}
/** Teks yang diawali tanda rumus diberi spasi agar tidak dijalankan sebagai rumus oleh Sheets. */
function cell_(v) { const s = String(v == null ? '' : v); return /^[=+\-@]/.test(s) ? ' ' + s : s; }
function read_(name) {
  const sh = book_().getSheetByName(name), n = sh.getLastRow(), cols = COLS[name];
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, cols.length).getValues().map(r => {
    const o = {};
    cols.forEach((c, i) => { o[c] = String(r[i]).replace(/^ (?=[=+\-@])/, ''); });
    return o;
  });
}
function toRow_(name, o) { return COLS[name].map(c => cell_(o[c])); }
function write_(name, rows) {
  const sh = book_().getSheetByName(name), old = sh.getLastRow() - 1, width = COLS[name].length;
  if (rows.length) {
    if (sh.getMaxRows() < rows.length + 1) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 1 - sh.getMaxRows());
    sh.getRange(2, 1, rows.length, width).setNumberFormat('@').setValues(rows.map(o => toRow_(name, o)));
  }
  if (old > rows.length) sh.getRange(rows.length + 2, 1, old - rows.length, width).clearContent();
}
function append_(name, rows) {
  if (!rows.length) return;
  const sh = book_().getSheetByName(name), at = sh.getLastRow() + 1;
  if (sh.getMaxRows() < at + rows.length) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 1);
  sh.getRange(at, 1, rows.length, COLS[name].length).setNumberFormat('@').setValues(rows.map(o => toRow_(name, o)));
}
function putRow_(name, i, o) { book_().getSheetByName(name).getRange(i + 2, 1, 1, COLS[name].length).setValues([toRow_(name, o)]); }
function locked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) fail_('Aplikasi sedang menyimpan perubahan lain. Coba lagi sebentar.');
  try { return fn(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
function bump_() { const v = String(Date.now()); props_().setProperty('IDX', v); return v; }
function log_(who, action, ref, note) {
  append_('AKTIVITAS', [{ waktu: now_(), pelaku: who, tindakan: action, rujukan: ref, keterangan: text_(note, 300) }]);
}

/* ------------------------------------------------------------------ */
/* Pengaturan tanpa kode                                              */
/* ------------------------------------------------------------------ */

let CFG_CACHE = null;
function cfg_() {
  if (CFG_CACHE) return CFG_CACHE;
  const base = { nama: 'SIPADU Akademik', instansi: 'FKIP Universitas Halu Oleo', moto: 'Arsip dokumen akademik, akreditasi, dan data fakultas', ttd: 'Bagian Akademik FKIP Universitas Halu Oleo',
    hari: 7, permintaan: true, jenis: APP.JENIS.slice(), unit: APP.UNIT.slice(), sinonim: [] };
  return CFG_CACHE = Object.assign(base, JSON.parse(props_().getProperty('CFG') || '{}'));
}
function logo_() {
  const p = props_().getProperties(); let s = '';
  for (let i = 0; p['LOGO_' + i]; i++) s += p['LOGO_' + i];
  return s;
}
function portal_() { const c = cfg_(); return { nama: c.nama, instansi: c.instansi, moto: c.moto, ttd: c.ttd, hari: c.hari, permintaan: c.permintaan, logo: logo_() }; }
function settings_(a, s) {
  const list = (v, must) => Array.from(new Set((Array.isArray(v) ? v : []).map(x => text_(x, 60)).filter(Boolean).concat(must))).slice(0, 60);
  const o = { nama: text_(a.nama, 40), instansi: text_(a.instansi, 80), moto: text_(a.moto, 140), ttd: text_(a.ttd, 120), hari: [1, 7, 30, 90].indexOf(Number(a.hari)) >= 0 ? Number(a.hari) : 7,
    permintaan: !!a.permintaan, jenis: list(a.jenis, ['Lainnya']), unit: list(a.unit, []), sinonim: list((a.sinonim || []).map(x => String(x)), []).filter(x => x.indexOf('=') > 0) };
  if (o.nama.length < 3) fail_('Nama aplikasi minimal 3 huruf.');
  if (!o.unit.length) fail_('Daftar unit tidak boleh kosong.');
  const json = JSON.stringify(o);
  if (Utilities.newBlob(json).getBytes().length > 8500) fail_('Daftar pengaturan terlalu panjang. Kurangi jenis, unit, atau istilah.');
  if (a.logo && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(a.logo) || a.logo.length > 80000)) fail_('Logo tidak dapat dipakai. Gunakan gambar PNG atau JPG.');
  locked_(() => {
    const p = props_(); p.setProperty('CFG', json); CFG_CACHE = null;
    if (a.logo != null) {
      Object.keys(p.getProperties()).filter(k => /^LOGO_/.test(k)).forEach(k => p.deleteProperty(k));
      for (let i = 0; i * 8000 < a.logo.length; i++) p.setProperty('LOGO_' + i, a.logo.slice(i * 8000, (i + 1) * 8000));
    }
    log_(s.user, 'PENGATURAN', '', 'Pengaturan aplikasi diperbarui');
  });
  return { cfg: cfg_(), portal: portal_() };
}

/* ------------------------------------------------------------------ */
/* Permintaan data dari luar: kirim, antrean, cek status              */
/* ------------------------------------------------------------------ */

function askSend_(a) {
  if (!cfg_().permintaan) fail_('Formulir permintaan sedang ditutup.');
  const o = { nama: text_(a.nama, 80), asal: text_(a.asal, 100), kontak: text_(a.kontak, 80), isi: note_(a.isi, 2000) };
  if (o.nama.length < 3 || o.isi.length < 5) fail_('Isi nama dan data yang diperlukan.');
  const cache = CacheService.getScriptCache(), n = Number(cache.get('minta') || 0);
  if (n >= 30) fail_('Permintaan sedang padat. Coba lagi dalam satu jam.');
  cache.put('minta', String(n + 1), 3600);
  Object.assign(o, { kode: random_(10).toUpperCase(), dibuat: now_(), status: 'BARU', kiriman: '', catatan: '' });
  locked_(() => append_('PERMINTAAN', [o]));
  return { kode: o.kode };
}
function askCheck_(a) {
  const kode = text_(a.kode, 20).toUpperCase(), cache = CacheService.getScriptCache(), n = Number(cache.get('cek') || 0);
  if (n >= 300) fail_('Pemeriksaan sedang padat. Coba lagi beberapa menit.');
  const x = /^[0-9A-F]{10}$/.test(kode) && read_('PERMINTAAN').find(r => r.kode === kode);
  if (!x) { cache.put('cek', String(n + 1), 600); fail_('Kode permintaan tidak ditemukan. Periksa kembali penulisannya.'); }
  return { status: x.status, dibuat: x.dibuat, isi: x.isi, catatan: x.catatan, kiriman: x.status === 'SELESAI' ? x.kiriman : '' };
}
function askList_() { return read_('PERMINTAAN').filter(x => x.status === 'BARU').slice(-100); }
function askClose_(a, s) {
  return locked_(() => {
    const rows = read_('PERMINTAAN'), i = rows.findIndex(x => x.kode === a.kode);
    if (i < 0) fail_('Permintaan tidak ditemukan.');
    rows[i].status = 'DITUTUP'; rows[i].catatan = text_(a.catatan, 500); putRow_('PERMINTAAN', i, rows[i]);
    log_(s.user, 'TUTUP PERMINTAAN', a.kode, rows[i].catatan);
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Akun dan sesi                                                      */
/* ------------------------------------------------------------------ */

function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function hash_(password, salt) { let h = salt + '|' + password; for (let i = 0; i < APP.HASH_ROUNDS; i++) h = sha_(salt + h); return h; }
function setAccount_(role, username, password) {
  const salt = random_(24);
  props_().setProperty('ACC_' + role, JSON.stringify({ u: username, s: salt, h: hash_(password, salt), v: random_(8) }));
}
function newAccount_(role) {
  const a = { username: role === 'admin' ? 'akademik' : 'fkip', password: random_(12) };
  setAccount_(role, a.username, a.password);
  return a;
}
function account0_(role) { return JSON.parse(props_().getProperty('ACC_' + role) || 'null'); }

function login_(a) {
  const u = text_(a.username, 80).toLowerCase(), pass = String(a.password || '').slice(0, 200), cache = CacheService.getScriptCache();
  const key = 'gagal_' + sha_(u).slice(0, 20), fails = Number(cache.get(key) || 0);
  if (fails >= 8) fail_('Terlalu banyak percobaan. Tunggu 10 menit, lalu coba lagi.');
  const role = ['admin', 'viewer'].find(r => { const x = account0_(r); return x && x.u.toLowerCase() === u && hash_(pass, x.s) === x.h; });
  if (!role) { cache.put(key, String(fails + 1), 600); fail_('Username atau password belum sesuai.'); }
  cache.remove(key);
  const p = props_(), all = p.getProperties(), acc = account0_(role), t = Date.now();
  Object.keys(all).filter(k => k.indexOf('S_') === 0 && JSON.parse(all[k]).e < t).forEach(k => p.deleteProperty(k));
  const token = random_(64);
  p.setProperty('S_' + sha_(token), JSON.stringify({ r: role, u: acc.u, v: acc.v, e: t + (a.remember ? 30 * APP.DAY : APP.DAY / 2) }));
  return { token: token, role: role };
}
function session_(token) {
  const raw = typeof token === 'string' && /^[0-9a-f]{64}$/.test(token) && props_().getProperty('S_' + sha_(token));
  const s = raw && JSON.parse(raw), acc = s && account0_(s.r);
  if (!s || s.e < Date.now() || !acc || acc.v !== s.v) fail_('Sesi sudah berakhir. Silakan masuk kembali.', 'LOGIN');
  return { role: s.r, user: s.u };
}
function logout_(a, s, token) { props_().deleteProperty('S_' + sha_(token)); return true; }

function account_(a, s) {
  const cur = account0_('admin'), role = a.role === 'viewer' ? 'viewer' : 'admin';
  if (hash_(String(a.current || ''), cur.s) !== cur.h) fail_('Password pengelola saat ini tidak sesuai.');
  const u = text_(a.username, 40), pass = String(a.password || '');
  if (!/^[\w.@-]{3,40}$/.test(u)) fail_('Username 3 sampai 40 karakter, tanpa spasi.');
  if (pass.length < 10) fail_('Password baru minimal 10 karakter.');
  const other = account0_(role === 'admin' ? 'viewer' : 'admin');
  if (other && other.u.toLowerCase() === u.toLowerCase()) fail_('Username sudah dipakai akun lain.');
  setAccount_(role, u, pass);
  log_(s.user, 'AKUN', role, 'Username dan password diperbarui');
  return { relogin: role === 'admin' };
}

/* ------------------------------------------------------------------ */
/* Pembacaan otomatis nama berkas                                     */
/* ------------------------------------------------------------------ */

const RULE_JENIS = [
  ['RPS', /\brps\b|rencana pembelajaran semester/],
  ['Kalender Akademik', /kalender (akademik|pendidikan)|\bkaldik\b/],
  ['Surat Tugas', /surat tugas/],
  ['Berita Acara', /berita acara/],
  ['Notulen', /notulen|notula|daftar hadir/],
  ['SK', /\bsk\b|surat keputusan|penunjukan/],
  ['Peraturan', /\bperaturan\b|\bperrek\b|permendik/],
  ['Pedoman', /pedoman|panduan|juknis|juklak|\bsop\b|prosedur/],
  ['Kerja Sama', /\bmou\b|\bmoa\b|\bpks\b|kerja ?sama/],
  ['Survei', /surve[iy]/],
  ['Akreditasi', /akreditasi|\blkps\b|\bled\b|lamdik|ban pt/],
  ['Rencana dan Road Map', /road ?map|renstra|renop|rencana strategis|rencana operasional|peta jalan/],
  ['Kurikulum', /kurikulum|capaian pembelajaran|\bcpl\b/],
  ['Jadwal', /jadwal/],
  ['Rekap Data', /rekap|rasio|\bdata\b|daftar|jumlah|beban studi/],
  ['Penjaminan Mutu', /penjaminan mutu|\bspmi?\b|\bami\b|audit mutu|monev/],
  ['Laporan', /laporan|analisis|evaluasi/],
  ['Formulir', /formulir|\bform\b|template|format|blanko/],
  ['Sertifikat', /sertifikat|piagam/],
  ['Surat', /\bsurat\b|undangan|edaran/]
];
const RULE_UNIT = [
  ['PPKn', /\bppkn\b|pancasila dan kewarganegaraan/], ['PG PAUD', /\bpaud\b/], ['PGSD', /\bpgsd\b|guru sekolah dasar/],
  ['Bimbingan dan Konseling', /bimbingan (dan )?konseling/], ['Pendidikan Bahasa Inggris', /bahasa inggris|\bpbi\b/],
  ['Pendidikan Bahasa Indonesia', /bahasa (dan sastra )?indonesia|\bpbsi\b/], ['Pendidikan Matematika', /matematika/],
  ['Pendidikan Fisika', /\bfisika\b/], ['Pendidikan Kimia', /\bkimia\b/], ['Pendidikan Biologi', /\bbiologi\b/],
  ['Pendidikan Geografi', /\bgeografi\b/], ['Pendidikan Sejarah', /\bsejarah\b/], ['Pendidikan Ekonomi', /\bekonomi\b/],
  ['Pendidikan Jasmani', /jasmani|\bpenjas/], ['FKIP', /\bfkip\b/], ['Universitas', /\buho\b|rektor|universitas/]
];
function plain_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.\-]+/g, ' ').replace(/\s+/g, ' ').trim(); }

function guessYear_(t) {
  let m = t.match(/(?:^|[^\d])(20\d{2})\s*\.\s*([12])(?!\d)/);
  if (m) return { tahun: m[1], semester: m[2] === '1' ? 'Ganjil' : 'Genap' };
  const semester = /\bganjil\b/.test(t) ? 'Ganjil' : /\bgenap\b/.test(t) ? 'Genap' : '';
  m = t.match(/(?:^|[^\d])(20\d{2})\s*(?:-|sd|s\.d\.?| )\s*(20\d{2})(?!\d)/);
  if (m && Number(m[2]) > Number(m[1]) && Number(m[2]) - Number(m[1]) <= 12) return { tahun: m[1] + '-' + m[2], semester: semester };
  m = t.match(/(?:^|[^\d])(20[0-4]\d)(?!\d)/);
  return { tahun: m ? m[1] : '', semester: semester };
}
/** Nama berkas diutamakan. Nama folder dipakai bila nama berkas tidak memberi petunjuk. */
function classify_(name, folder) {
  const base = String(name || '').replace(/\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|zip|rar|csv|txt|odt|ods)$/i, '');
  const own = plain_(base), near = String(folder || '').split(' / ').slice(1).reverse().map(plain_), leaf = near.join(' ');
  const pick = (rules, fallback) => { const hit = [own].concat(near).reduce((hit, t) => hit || rules.find(r => r[1].test(t)), null); return hit ? hit[0] : fallback; };
  // Jenis dan unit yang ditambahkan pengelola dikenali dari namanya sendiri.
  const extra = (list, base) => list.filter(x => base.indexOf(x) < 0).sort((a, b) => b.length - a.length).find(x => (' ' + own + ' ').indexOf(' ' + plain_(x) + ' ') >= 0);
  const c = cfg_(), valid = (v, list, fallback) => list.indexOf(v) >= 0 ? v : fallback;
  const y1 = guessYear_(own), y2 = guessYear_(leaf);
  const judul = base.replace(/_/g, ' ').replace(/\(\d+\)\s*$/, '').replace(/^\s*ok\b\s*/i, '').replace(/[\s-]+ok\s*$/i, '').replace(/\s+/g, ' ').trim();
  return { judul: judul || String(name || 'Tanpa nama'), jenis: valid(extra(c.jenis, APP.JENIS) || pick(RULE_JENIS, 'Lainnya'), c.jenis, 'Lainnya'),
    unit: valid(extra(c.unit, APP.UNIT) || pick(RULE_UNIT, c.unit[0]), c.unit, c.unit[0]),
    tahun: y1.tahun || y2.tahun, semester: y1.semester || (y1.tahun ? '' : y2.semester) };
}

/* ------------------------------------------------------------------ */
/* Indeks dan sinkronisasi folder Drive                               */
/* ------------------------------------------------------------------ */

const FOLDER = 'application/vnd.google-apps.folder', SHORTCUT = 'application/vnd.google-apps.shortcut';
const FILE_FIELDS = 'id,name,mimeType,size,modifiedTime,webViewLink,parents,permissionIds,shortcutDetails';

function driveId_(url) {
  const s = String(url || '').trim(), m = s.match(/\/folders\/([\w-]{15,})/) || s.match(/\/d\/([\w-]{15,})/) || s.match(/[?&]id=([\w-]{15,})/) || s.match(/^([\w-]{20,})$/);
  if (!m) fail_('Tautan Google Drive tidak dikenali.');
  return m[1];
}
function getFile_(id) {
  try { return Drive.Files.get(id, { fields: FILE_FIELDS, supportsAllDrives: true }); }
  catch (e) { fail_('Berkas atau folder tidak dapat dibuka oleh akun pemilik aplikasi. Periksa izin di Drive.'); }
}
function toDoc_(f, folder, source, akses) {
  const c = classify_(f.name, folder), t = f.modifiedTime ? Utilities.formatDate(new Date(f.modifiedTime), APP.TZ, 'yyyy-MM-dd HH:mm:ss') : now_();
  return Object.assign(c, { id: f.id, kunci: '', catatan: '', akses: akses || 'INTERNAL', status: 'AKTIF', nama: f.name, mime: f.mimeType,
    ukuran: String(f.size || 0), url: f.webViewLink || 'https://drive.google.com/open?id=' + f.id, folder: folder, sumber: source,
    terbuka: (f.permissionIds || []).some(x => /^anyone/.test(x)) ? '1' : '', pin: '', kirim: '0', manual: '', diubah: t, dicatat: now_() });
}

/** Menelusuri folder sumber beserta seluruh subfolder. */
function scan_(source, deadline) {
  const paths = {}, found = {}; let queue = [source.id], complete = true;
  paths[source.id] = source.nama;
  getFile_(source.id); // folder yang izinnya dicabut harus gagal di sini, bukan dianggap kosong
  while (queue.length) {
    const group = queue.splice(0, 30); let page = null;
    do {
      if (Date.now() > deadline) return { found: found, complete: false };
      const res = Drive.Files.list({ q: '(' + group.map(id => "'" + id + "' in parents").join(' or ') + ') and trashed = false', pageSize: 1000,
        pageToken: page, fields: 'nextPageToken,files(' + FILE_FIELDS + ')', supportsAllDrives: true, includeItemsFromAllDrives: true });
      (res.files || []).forEach(f => {
        const parent = (f.parents || []).find(x => paths[x]) || group[0], path = paths[parent];
        if (f.mimeType === SHORTCUT) {
          const d = f.shortcutDetails || {};
          if (!d.targetId) return;
          if (d.targetMimeType !== FOLDER) {
            try { f = Drive.Files.get(d.targetId, { fields: FILE_FIELDS, supportsAllDrives: true }); } catch (e) { return; }
          } else f = { id: d.targetId, name: f.name, mimeType: FOLDER };
        }
        if (f.mimeType === FOLDER) { if (!paths[f.id]) { paths[f.id] = path + ' / ' + f.name; queue.push(f.id); } }
        else found[f.id] = toDoc_(f, path, source.id, source.akses);
      });
      page = res.nextPageToken;
    } while (page);
  }
  return { found: found, complete: complete };
}

/** Menggabungkan hasil penelusuran. Isian manual pengelola tidak pernah ditimpa. */
function merge_(rows, found, scannedSources) {
  const stat = { added: 0, updated: 0, missing: 0 }, seen = {};
  rows.forEach(d => {
    const f = found[d.id]; seen[d.id] = 1;
    if (!f) {
      if (d.status === 'AKTIF' && scannedSources[d.sumber]) { d.status = 'HILANG'; stat.missing++; }
      return;
    }
    let changed = false;
    const set = (k, v) => { if (String(d[k]) !== String(v)) { d[k] = v; changed = true; } };
    ['nama', 'mime', 'ukuran', 'url', 'folder', 'terbuka', 'diubah'].forEach(k => set(k, f[k]));
    if (!d.manual) ['judul', 'jenis', 'tahun', 'semester', 'unit'].forEach(k => set(k, f[k]));
    if (d.status === 'HILANG' || d.status === 'LEPAS') { set('status', 'AKTIF'); set('sumber', f.sumber); }
    if (changed) stat.updated++;
  });
  Object.keys(found).forEach(id => { if (!seen[id]) { rows.push(found[id]); stat.added++; } });
  return stat;
}

function runSync_(who, onlyId) {
  const deadline = Date.now() + 270000, sources = read_('SUMBER').filter(s => !onlyId || s.id === onlyId), all = {}, scanned = {}, counts = {}, problems = [];
  sources.forEach(s => {
    try {
      const r = scan_(s, deadline);
      Object.keys(r.found).forEach(id => { if (!all[id]) all[id] = r.found[id]; });
      if (r.complete) { scanned[s.id] = 1; counts[s.id] = Object.keys(r.found).length; } else problems.push(s.nama + ': belum tuntas, jalankan sekali lagi');
    } catch (e) { problems.push(s.nama + ': ' + String(e.message || e).slice(0, 120)); }
  });
  return locked_(() => {
    const rows = read_('DOKUMEN'), stat = merge_(rows, all, scanned);
    if (stat.added || stat.updated || stat.missing) { write_('DOKUMEN', rows); bump_(); }
    const src = read_('SUMBER');
    src.forEach(s => { if (scanned[s.id]) { s.sinkron = now_(); s.jumlah = String(counts[s.id]); } });
    write_('SUMBER', src);
    log_(who, 'SINKRON', '', stat.added + ' baru, ' + stat.updated + ' berubah, ' + stat.missing + ' hilang' + (problems.length ? '. ' + problems.join('; ') : ''));
    stat.problems = problems;
    return stat;
  });
}
function syncNow_(a, s) { return runSync_(s.user, a.id ? String(a.id) : ''); }

function visible_(role) { return read_('DOKUMEN').filter(d => d.status === 'AKTIF' && (role === 'admin' || d.akses === 'PUBLIK')); }
function clientDoc_(d) { const o = Object.assign({}, d); delete o.manual; delete o.status; delete o.dicatat; return o; }

function boot_(a, s) {
  const v = props_().getProperty('IDX') + '.' + s.role, admin = s.role === 'admin', out = { role: s.role, user: s.user, version: v, jenis: cfg_().jenis, unit: cfg_().unit, sinonim: cfg_().sinonim, portal: portal_() };
  try { out.url = ScriptApp.getService().getUrl(); } catch (e) { out.url = ''; }
  if (a.version !== v) out.docs = visible_(s.role).map(clientDoc_);
  if (admin) {
    const up = props_().getProperty('UPLOAD_ID');
    out.sources = read_('SUMBER').map(x => Object.assign(x, { bawaan: x.id === up }));
    out.cfg = cfg_();
    out.asks = askList_();
    out.packs = read_('PAKET').map(p => ({ id: p.id, nama: p.nama, dokumen: JSON.parse(p.dokumen || '[]') }));
  }
  return out;
}

/** Mencari kata di dalam isi dokumen, termasuk hasil OCR yang dibuat Google Drive. */
function inside_(a, s) {
  const q = text_(a.query, 120);
  if (q.length < 3) fail_('Ketik minimal 3 huruf.');
  const ok = {}, ids = []; visible_(s.role).forEach(d => { ok[d.id] = 1; });
  let page = null, n = 0;
  do {
    const r = Drive.Files.list({ q: "fullText contains '" + q.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "' and trashed = false and mimeType != '" + FOLDER + "'",
      pageSize: 200, pageToken: page, fields: 'nextPageToken,files(id)', supportsAllDrives: true, includeItemsFromAllDrives: true });
    (r.files || []).forEach(f => { if (ok[f.id]) ids.push(f.id); });
    page = r.nextPageToken;
  } while (page && ++n < 4 && ids.length < 60);
  return ids.slice(0, 60);
}

/* ------------------------------------------------------------------ */
/* Pengelolaan dokumen                                                */
/* ------------------------------------------------------------------ */

function patch_(d, p) {
  const manual = ['judul', 'jenis', 'tahun', 'semester', 'unit'];
  if (p.judul != null) { p.judul = text_(p.judul, 200); if (p.judul.length < 3) fail_('Judul minimal 3 huruf.'); }
  if (p.jenis != null && cfg_().jenis.indexOf(p.jenis) < 0) fail_('Jenis dokumen tidak dikenali.');
  if (p.unit != null && cfg_().unit.indexOf(p.unit) < 0) fail_('Unit tidak dikenali.');
  if (p.tahun != null && p.tahun !== '' && !/^20\d{2}(-20\d{2})?$/.test(p.tahun)) fail_('Tahun ditulis 2026 atau 2025-2029.');
  if (p.semester != null && ['', 'Ganjil', 'Genap'].indexOf(p.semester) < 0) fail_('Semester tidak dikenali.');
  if (p.akses != null && ['PUBLIK', 'INTERNAL'].indexOf(p.akses) < 0) fail_('Akses tidak dikenali.');
  if (p.status != null && ['AKTIF', 'SEMBUNYI'].indexOf(p.status) < 0) fail_('Status tidak dikenali.');
  if (p.kunci != null) p.kunci = text_(p.kunci, 400);
  if (p.catatan != null) p.catatan = text_(p.catatan, 800);
  manual.concat(['akses', 'status', 'kunci', 'catatan']).forEach(k => {
    if (p[k] == null) return;
    if (manual.indexOf(k) >= 0 && d[k] !== p[k]) d.manual = '1';
    d[k] = p[k];
  });
}
function saveDoc_(a, s) {
  return locked_(() => {
    const rows = read_('DOKUMEN'), i = rows.findIndex(d => d.id === a.id);
    if (i < 0) fail_('Dokumen tidak ditemukan.');
    patch_(rows[i], a.patch || {}); putRow_('DOKUMEN', i, rows[i]);
    log_(s.user, 'UBAH', a.id, rows[i].judul);
    return { doc: clientDoc_(rows[i]), version: bump_() + '.admin' };
  });
}
function setMany_(a, s) {
  const ids = {}; (a.ids || []).slice(0, 1000).forEach(x => { ids[x] = 1; });
  return locked_(() => {
    const rows = read_('DOKUMEN'); let n = 0;
    rows.forEach(d => { if (ids[d.id]) { patch_(d, Object.assign({}, a.patch)); n++; } });
    write_('DOKUMEN', rows); bump_();
    log_(s.user, 'UBAH BANYAK', '', n + ' dokumen: ' + JSON.stringify(a.patch));
    return { count: n };
  });
}
function pin_(a) {
  return locked_(() => {
    const rows = read_('DOKUMEN'), i = rows.findIndex(d => d.id === a.id);
    if (i < 0) fail_('Dokumen tidak ditemukan.');
    rows[i].pin = a.on ? '1' : ''; putRow_('DOKUMEN', i, rows[i]);
    return { version: bump_() + '.admin' };
  });
}
function addLink_(a, s) {
  const f = getFile_(driveId_(a.url));
  if (f.mimeType === FOLDER) fail_('Tautan ini folder. Tambahkan melalui Kelola > Folder sumber agar seluruh isinya ikut terbaca.');
  return locked_(() => {
    const rows = read_('DOKUMEN'), i = rows.findIndex(d => d.id === f.id);
    if (i >= 0) {
      if (rows[i].status === 'AKTIF') fail_('Dokumen ini sudah ada: ' + rows[i].judul);
      rows[i].status = 'AKTIF'; putRow_('DOKUMEN', i, rows[i]);
    } else append_('DOKUMEN', [toDoc_(f, 'Tautan', 'TAUTAN', 'INTERNAL')]);
    bump_(); log_(s.user, 'TAMBAH TAUTAN', f.id, f.name);
    return { id: f.id, nama: f.name };
  });
}
function addSource_(a, s) {
  const f = getFile_(driveId_(a.url)), akses = a.akses === 'PUBLIK' ? 'PUBLIK' : 'INTERNAL';
  if (f.mimeType !== FOLDER) fail_('Tautan ini bukan folder.');
  locked_(() => {
    if (read_('SUMBER').some(x => x.id === f.id)) fail_('Folder ini sudah terdaftar.');
    append_('SUMBER', [{ id: f.id, nama: f.name, url: f.webViewLink, akses: akses, sinkron: '', jumlah: '0' }]);
    log_(s.user, 'TAMBAH SUMBER', f.id, f.name);
  });
  return runSync_(s.user, f.id);
}
function removeSource_(a, s) {
  if (a.id === props_().getProperty('UPLOAD_ID')) fail_('Folder arsip utama tidak dapat dilepas.');
  return locked_(() => {
    write_('SUMBER', read_('SUMBER').filter(x => x.id !== a.id));
    const rows = read_('DOKUMEN');
    rows.forEach(d => { if (d.sumber === a.id && d.status === 'AKTIF') d.status = 'LEPAS'; });
    write_('DOKUMEN', rows); bump_(); log_(s.user, 'LEPAS SUMBER', a.id, '');
    return true;
  });
}

function savePack_(a, s) {
  const nama = text_(a.nama, 100), ids = (a.dokumen || []).map(String).slice(0, 200);
  if (nama.length < 3 || !ids.length) fail_('Paket memerlukan nama dan minimal satu dokumen.');
  return locked_(() => {
    const rows = read_('PAKET'), o = { id: a.id || random_(12), nama: nama, dokumen: JSON.stringify(ids), diubah: now_() }, i = rows.findIndex(x => x.id === o.id);
    if (i >= 0) putRow_('PAKET', i, o); else append_('PAKET', [o]);
    log_(s.user, 'PAKET', o.id, nama);
    return { id: o.id };
  });
}
function deletePack_(a) { return locked_(() => { write_('PAKET', read_('PAKET').filter(x => x.id !== a.id)); return true; }); }

/* ------------------------------------------------------------------ */
/* Unduh dan unggah bertahap                                          */
/* ------------------------------------------------------------------ */

const EXPORT = {
  'application/vnd.google-apps.document': ['application/pdf', '.pdf'],
  'application/vnd.google-apps.presentation': ['application/pdf', '.pdf'],
  'application/vnd.google-apps.drawing': ['application/pdf', '.pdf'],
  'application/vnd.google-apps.spreadsheet': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.xlsx']
};
const DRIVE_URL = 'https://www.googleapis.com/drive/v3/files/';
function auth_() { return { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }; }

function filePart_(d, offset) {
  const start = Math.max(0, Math.floor(Number(offset) || 0)), google = d.mime.indexOf('application/vnd.google-apps.') === 0;
  if (google) {
    const ex = EXPORT[d.mime];
    if (!ex) fail_('Jenis berkas ini hanya dapat dibuka melalui Google Drive.');
    const r = UrlFetchApp.fetch(DRIVE_URL + d.id + '/export?mimeType=' + encodeURIComponent(ex[0]), { headers: auth_(), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) fail_('Google belum dapat mengubah berkas ini. Buka melalui Drive.');
    const b = r.getContent();
    return { name: d.nama + ex[1], mime: ex[0], size: b.length, next: 0, data: Utilities.base64Encode(b) };
  }
  const size = Number(d.ukuran) || 0;
  if (!size) return { name: d.nama, mime: d.mime, size: 0, next: 0, data: '' };
  if (start >= size) fail_('Bagian berkas tidak tersedia.');
  const end = Math.min(size, start + APP.DOWN_CHUNK) - 1;
  const r = UrlFetchApp.fetch(DRIVE_URL + d.id + '?alt=media&supportsAllDrives=true', { headers: Object.assign({ Range: 'bytes=' + start + '-' + end }, auth_()), muteHttpExceptions: true });
  const code = r.getResponseCode();
  if (code !== 206 && code !== 200) fail_(code === 404 ? 'Berkas tidak ditemukan di Drive. Jalankan sinkronisasi.' : 'Drive menolak unduhan (kode ' + code + ').');
  const b = r.getContent(), whole = code === 200;
  return { name: d.nama, mime: d.mime, size: whole ? b.length : size, next: whole || end + 1 >= size ? 0 : end + 1, data: Utilities.base64Encode(b) };
}
function chunk_(a, s) {
  const d = visible_(s.role).find(x => x.id === a.id);
  if (!d) fail_('Dokumen tidak tersedia untuk akun ini.');
  return filePart_(d, a.offset);
}

function childFolder_(parent, name) { const f = DriveApp.getFolderById(parent), it = f.getFoldersByName(name); return (it.hasNext() ? it.next() : f.createFolder(name)).getId(); }

function uploadStart_(a) {
  const name = text_(a.name, 180).replace(/[\\/]/g, '-'), size = Number(a.size), mime = text_(a.mime, 120) || 'application/octet-stream';
  if (!name || !(size > 0)) fail_('Berkas kosong atau tidak terbaca.');
  if (size > APP.MAX_UPLOAD) fail_('Maksimum 200 MB per berkas. Untuk berkas lebih besar, unggah langsung ke folder Drive.');
  const root = props_().getProperty('UPLOAD_ID'), path = folderFor_(classify_(name, '').jenis);
  const parent = locked_(() => path.reduce((id, name) => childFolder_(id, name), root));
  const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', { method: 'post', contentType: 'application/json',
    headers: Object.assign({ 'X-Upload-Content-Type': mime }, auth_()), payload: JSON.stringify({ name: name, mimeType: mime, parents: [parent] }), muteHttpExceptions: true });
  const h = r.getHeaders(), location = h.Location || h.location;
  if (r.getResponseCode() !== 200 || !location) fail_('Drive belum menerima unggahan. Coba lagi.');
  const id = random_(32);
  CacheService.getScriptCache().put('up_' + id, JSON.stringify({ url: location, size: size, folder: ['ARSIP AKADEMIK FKIP UHO'].concat(path).join(' / '), root: root }), 21600);
  return { id: id, chunk: APP.UP_CHUNK };
}
function uploadChunk_(a, s) {
  const raw = CacheService.getScriptCache().get('up_' + text_(a.id, 40));
  if (!raw) fail_('Sesi unggah berakhir. Ulangi unggahan.');
  const u = JSON.parse(raw), bytes = Utilities.base64Decode(String(a.data || '')), start = Number(a.offset) || 0, end = start + bytes.length - 1;
  if (!bytes.length || end >= u.size) fail_('Bagian berkas tidak sesuai. Ulangi unggahan.');
  const r = UrlFetchApp.fetch(u.url, { method: 'put', payload: bytes, headers: { 'Content-Range': 'bytes ' + start + '-' + end + '/' + u.size }, followRedirects: false, muteHttpExceptions: true });
  const code = r.getResponseCode();
  if (code === 308) return { next: end + 1 };
  if (code !== 200 && code !== 201) fail_('Unggahan terputus (kode ' + code + '). Ulangi berkas ini.');
  const f = getFile_(JSON.parse(r.getContentText()).id), doc = toDoc_(f, u.folder, u.root, 'INTERNAL');
  locked_(() => { append_('DOKUMEN', [doc]); bump_(); log_(s.user, 'UNGGAH', f.id, f.name); });
  return { done: true, doc: clientDoc_(doc) };
}

/* ------------------------------------------------------------------ */
/* Kiriman: satu tautan berbatas waktu untuk banyak dokumen           */
/* ------------------------------------------------------------------ */

function pickDocs_(ids) {
  const want = (ids || []).map(String).slice(0, 100), map = {};
  visible_('admin').forEach(d => { map[d.id] = d; });
  const list = want.map(id => map[id]).filter(Boolean);
  if (!list.length) fail_('Pilih minimal satu dokumen.');
  return list;
}
function markSent_(ids) {
  const rows = read_('DOKUMEN');
  rows.forEach((d, i) => { if (ids.indexOf(d.id) >= 0) { d.kirim = String((Number(d.kirim) || 0) + 1); putRow_('DOKUMEN', i, d); } });
}
function shareCreate_(a, s) {
  const list = pickDocs_(a.ids), days = [1, 7, 30, 90].indexOf(Number(a.days)) >= 0 ? Number(a.days) : 7;
  const o = { kode: random_(24), judul: text_(a.judul, 120) || (list.length === 1 ? list[0].judul : list.length + ' dokumen'), penerima: text_(a.penerima, 120), pesan: note_(a.pesan, 800),
    dokumen: JSON.stringify(list.map(d => d.id)), dibuat: now_(), sampai: String(Date.now() + days * APP.DAY), status: 'AKTIF', dibuka: '0', terakhir: '' };
  locked_(() => {
    if (a.permintaan) {
      const rows = read_('PERMINTAAN'), i = rows.findIndex(x => x.kode === a.permintaan);
      if (i < 0) fail_('Permintaan tidak ditemukan.');
      Object.assign(rows[i], { status: 'SELESAI', kiriman: o.kode, catatan: text_(a.catatan, 500) }); putRow_('PERMINTAAN', i, rows[i]);
    }
    append_('KIRIMAN', [o]); markSent_(list.map(d => d.id)); log_(s.user, 'KIRIMAN', o.kode.slice(0, 6), o.judul + (o.penerima ? ' kepada ' + o.penerima : '')); });
  return { kode: o.kode, sampai: Number(o.sampai) };
}
function shareGet_(kode) {
  const rows = /^[A-Za-z0-9]{24}$/.test(String(kode)) ? read_('KIRIMAN') : [], i = rows.findIndex(x => x.kode === kode), x = rows[i];
  if (!x || x.status !== 'AKTIF' || Number(x.sampai) < Date.now()) fail_('Tautan ini sudah berakhir atau dicabut. Hubungi pengirim untuk tautan baru.');
  const ids = JSON.parse(x.dokumen), map = {};
  read_('DOKUMEN').forEach(d => { if (d.status === 'AKTIF') map[d.id] = d; });
  return { i: i, row: x, docs: ids.map(id => map[id]).filter(Boolean) };
}
function shareOpen_(a) {
  const x = shareGet_(a.kode);
  try { locked_(() => { const rows = read_('KIRIMAN'), i = rows.findIndex(r => r.kode === a.kode); rows[i].dibuka = String(Number(rows[i].dibuka) + 1); rows[i].terakhir = now_(); putRow_('KIRIMAN', i, rows[i]); }); } catch (e) { /* hitungan buka tidak boleh menghalangi penerima */ }
  return { judul: x.row.judul, pesan: x.row.pesan, sampai: Number(x.row.sampai),
    docs: x.docs.map(d => ({ id: d.id, judul: d.judul, nama: d.nama, mime: d.mime, ukuran: d.ukuran, jenis: d.jenis, tahun: d.tahun, unit: d.unit })) };
}
function shareChunk_(a) {
  const d = shareGet_(a.kode).docs.find(x => x.id === a.id);
  if (!d) fail_('Dokumen tidak ada dalam kiriman ini.');
  return filePart_(d, a.offset);
}
function shareList_() {
  const t = Date.now();
  return read_('KIRIMAN').reverse().slice(0, 100).map(x => ({ kode: x.kode, judul: x.judul, penerima: x.penerima, jumlah: JSON.parse(x.dokumen).length, dibuat: x.dibuat,
    sampai: Number(x.sampai), aktif: x.status === 'AKTIF' && Number(x.sampai) > t, dibuka: Number(x.dibuka), terakhir: x.terakhir }));
}
function shareRevoke_(a, s) {
  return locked_(() => {
    const rows = read_('KIRIMAN'), i = rows.findIndex(x => x.kode === a.kode);
    if (i < 0) fail_('Kiriman tidak ditemukan.');
    rows[i].status = 'DICABUT'; putRow_('KIRIMAN', i, rows[i]); log_(s.user, 'CABUT KIRIMAN', a.kode.slice(0, 6), rows[i].judul);
    return true;
  });
}

function email_(a, s) {
  const to = String(a.to || '').split(/[,;\s]+/).filter(Boolean);
  if (!to.length || to.length > 20 || to.some(x => !/^[^@\s,;<>]+@[^@\s,;<>]+\.[a-z]{2,}$/i.test(x))) fail_('Periksa kembali alamat email penerima.');
  const list = pickDocs_(a.ids), body = note_(a.body, 6000), subject = text_(a.subject, 200) || 'Dokumen Akademik FKIP UHO', files = [];
  if (a.attach) {
    if (list.reduce((n, d) => n + (Number(d.ukuran) || 0), 0) > APP.MAIL_LIMIT) fail_('Total lampiran melebihi 18 MB. Kirim sebagai tautan.');
    list.forEach(d => {
      const ex = EXPORT[d.mime], r = UrlFetchApp.fetch(DRIVE_URL + d.id + (ex ? '/export?mimeType=' + encodeURIComponent(ex[0]) : '?alt=media&supportsAllDrives=true'), { headers: auth_(), muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) fail_('Berkas tidak dapat dilampirkan: ' + d.judul);
      files.push(r.getBlob().setName(d.nama + (ex ? ex[1] : '')));
    });
  }
  if (MailApp.getRemainingDailyQuota() < to.length) fail_('Kuota email harian Google sudah habis. Gunakan tautan atau WhatsApp.');
  MailApp.sendEmail({ to: to.join(','), subject: subject, body: body, name: 'Akademik FKIP UHO', attachments: files });
  try { locked_(() => { if (a.attach) markSent_(list.map(d => d.id)); log_(s.user, 'EMAIL', to.join(', '), subject); }); } catch (e) { console.error(e); }
  return { sent: to.length };
}

/* ------------------------------------------------------------------ */
/* Pemindahan arsip SIPADU 7                                          */
/* ------------------------------------------------------------------ */

function importV7_(a, s) {
  let ss; try { ss = SpreadsheetApp.openById(driveId_(a.url)); } catch (e) { fail_('Spreadsheet SIPADU 7 tidak dapat dibuka.'); }
  const A = ss.getSheetByName('ARSIP'), B = ss.getSheetByName('BERKAS');
  if (!A || !B) fail_('Spreadsheet ini bukan basis data SIPADU 7.');
  const docs = v7Docs_(A.getDataRange().getValues().slice(1), B.getDataRange().getValues().slice(1));
  return locked_(() => {
    const have = {}; read_('DOKUMEN').forEach(d => { have[d.id] = 1; });
    const fresh = docs.filter(d => !have[d.id]);
    append_('DOKUMEN', fresh); bump_(); log_(s ? s.user : 'pemasangan', 'IMPOR SIPADU 7', '', fresh.length + ' berkas');
    return { added: fresh.length, skipped: docs.length - fresh.length };
  });
}
function v7Docs_(archives, files) {
  const byId = {}, seen = {}, out = [];
  archives.forEach(r => { if (r[0] && r[7] !== 'HAPUS') byId[r[0]] = r; });
  files.forEach(f => {
    const r = byId[f[1]], id = String(f[4]);
    if (!r || Number(f[2]) !== Number(r[8]) || !id || seen[id] || String(f[9]).toLowerCase() === 'true') return;
    seen[id] = 1;
    const many = files.filter(x => x[1] === f[1] && Number(x[2]) === Number(r[8])).length > 1;
    const c = classify_(f[3], ''), g = classify_(String(r[1]), ''), unit = APP.UNIT.indexOf(String(r[3])) >= 0 ? String(r[3]) : c.unit;
    out.push({ id: id, judul: many ? r[1] + ' - ' + c.judul : String(r[1]), jenis: g.jenis !== 'Lainnya' ? g.jenis : c.jenis, tahun: g.tahun || String(r[2]), semester: g.semester, unit: unit,
      kunci: text_(r[6] + ', ' + r[4], 400), catatan: text_(r[5], 800), akses: r[7] === 'PUBLIK' ? 'PUBLIK' : 'INTERNAL', status: 'AKTIF', nama: String(f[3]), mime: String(f[6]),
      ukuran: String(f[7] || 0), url: String(f[5]), folder: 'SIPADU 7', sumber: 'V7', terbuka: '', pin: '', kirim: '0', manual: '1', diubah: String(r[10]), dicatat: now_() });
  });
  return out;
}
