/* Jalankan: node tests/run.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const create = require('./gas-mock.js'), S = require('../docs/search.js');
const code = fs.readFileSync(path.join(__dirname, '../gas/Code.gs'), 'utf8');
const EXPOSE = ['api', 'setupSipadu', 'classify_', 'merge_', 'read_', 'setAccount_', 'v7Docs_', 'doPost', 'resetPengelola', 'write_', 'random_'];
function boot(extra) {
  const files = JSON.parse(JSON.stringify(require('../scripts/demo-data.js'))), g = create(files), names = Object.keys(g).filter(k => k[0] !== '_');
  if (extra) extra(g);
  const c = new Function(...names, 'console', code + '\nreturn {' + EXPOSE.join(',') + '};')(...names.map(n => g[n]), { error() {}, log() {} });
  c.setupSipadu(); c.setAccount_('admin', 'akademik', 'rahasia-admin'); c.setAccount_('viewer', 'fkip', 'rahasia-lihat');
  const call = (fn, args, token) => c.api({ fn, args, token });
  const login = (u, p) => call('login', { username: u, password: p }).data.token;
  return { g, c, call, admin: login('akademik', 'rahasia-admin'), viewer: login('fkip', 'rahasia-lihat') };
}
const SRC = 'https://drive.google.com/drive/folders/DEMOFOLDER0000000000000001?usp=sharing';
let n = 0; const test = (name, fn) => { try { fn(); n++; console.log('ok   ' + name); } catch (e) { console.log('GAGAL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const ok = r => { assert(r.ok, r.error); return r.data; };

const E = boot(); let docs;
test('pembacaan nama berkas', () => {
  const t = (name, folder, want) => { const c = E.c.classify_(name, folder || ''); Object.keys(want).forEach(k => assert.strictEqual(c[k], want[k], name + ' > ' + k + ': ' + c[k])); };
  t('2025.2_LAPORAN SURVEY KEPUASAN TERHADAP LAYANAN AKADEMIK_OK.pdf', '', { tahun: '2025', semester: 'Genap', jenis: 'Survei' });
  t('PERATURAN REKTOR TENTANG KALENDER AKADEMIK UHO TAHUN 2026-2027.pdf', '', { tahun: '2026-2027', jenis: 'Kalender Akademik', unit: 'Universitas' });
  t('SK_VISI_MISI_FKIP_2025-2029_DISAHKAN SENAT_26-11-2025.pdf', '', { tahun: '2025-2029', jenis: 'SK', unit: 'FKIP' });
  t('RPS MK TORI SASTRA.xlsx', 'SPM / RPS / Pendidikan Bahasa Inggris 2023', { jenis: 'RPS', unit: 'Pendidikan Bahasa Inggris', tahun: '2023' });
  t('Rekap_Rasio_Pembimbing_Akademik_FKIP_UHO_2026.pdf', '', { jenis: 'Rekap Data', tahun: '2026', unit: 'FKIP' });
  t('OK_ROAD MAP PENELITIAN  FKIP 2025-2029.pdf', '', { judul: 'ROAD MAP PENELITIAN FKIP 2025-2029', jenis: 'Rencana dan Road Map' });
  t('Scan0012.pdf', 'Arsip / Yudisium', { jenis: 'Lainnya', tahun: '' });
});
test('sinkronisasi folder, halaman bertingkat, dan pintasan', () => {
  E.g._page = 3;
  const f = E.g._.files, target = E.g._.addFile({ name: 'Edaran UTS 2026.pdf', mimeType: 'application/pdf', size: '10', parents: ['elsewhere'], modifiedTime: '2026-01-01T00:00:00Z' });
  E.g._.addFile({ name: 'pintasan', mimeType: 'application/vnd.google-apps.shortcut', parents: ['DEMOFOLDER0000000000000001'], shortcutDetails: { targetId: target.id, targetMimeType: 'application/pdf' } });
  const r = ok(E.call('addSource', { url: SRC }, E.admin)); assert.deepStrictEqual(r.problems, []);
  docs = ok(E.call('boot', {}, E.admin)).docs;
  assert.strictEqual(docs.length, f.filter(x => /^D0/.test(x.id)).length + 1); assert(docs.some(d => d.id === target.id));
  assert.strictEqual(ok(E.call('sync', {}, E.admin)).added, 0);
  assert(!E.call('addSource', { url: SRC }, E.admin).ok);
});
const find = s => docs.find(d => d.nama.includes(s));
test('isian manual tidak ditimpa, berkas hilang ditandai dan dapat kembali', () => {
  const d = find('Scan0012'), raw = E.g._.files.find(x => x.id === d.id);
  ok(E.call('saveDoc', { id: d.id, patch: { judul: '=HYPERLINK("x") Berita Acara Yudisium', jenis: 'Berita Acara', tahun: '2026' } }, E.admin));
  raw.name = 'Scan-baru.pdf'; ok(E.call('sync', {}, E.admin));
  let x = E.c.read_('DOKUMEN').find(y => y.id === d.id); assert.strictEqual(x.nama, 'Scan-baru.pdf'); assert.strictEqual(x.judul, '=HYPERLINK("x") Berita Acara Yudisium');
  raw.trashed = true; assert.strictEqual(ok(E.call('sync', {}, E.admin)).missing, 1);
  raw.trashed = false; ok(E.call('sync', {}, E.admin)); x = E.c.read_('DOKUMEN').find(y => y.id === d.id); assert.strictEqual(x.status, 'AKTIF');
});
test('folder yang tidak dapat dibuka tidak mengosongkan arsip', () => {
  const src = E.g._.files.find(x => x.id === 'DEMOFOLDER0000000000000001'); src.trashed = true;
  const r = ok(E.call('sync', {}, E.admin)); assert.strictEqual(r.missing, 0); assert.strictEqual(r.problems.length, 1); src.trashed = false;
});
test('batas akses pengguna', () => {
  assert.strictEqual(ok(E.call('boot', {}, E.viewer)).docs.length, 0);
  assert(!E.call('chunk', { id: find('SK Penunjukan').id }, E.viewer).ok);
  ['saveDoc', 'shareCreate', 'email', 'sync', 'account', 'uploadStart', 'shareList'].forEach(f => assert(/pengelola/.test(E.call(f, {}, E.viewer).error), f));
  ['boot', 'chunk', 'sync', 'constructor', '__proto__', 'login_'].forEach(f => assert(!E.call(f, {}, 'f'.repeat(64)).ok, f));
  ok(E.call('setMany', { ids: [find('KALENDER AKADEMIK UHO TAHUN 2026').id], patch: { akses: 'PUBLIK' } }, E.admin));
  const v = ok(E.call('boot', {}, E.viewer)); assert.strictEqual(v.docs.length, 1); assert(!v.sources && !v.packs);
});
test('unduh dan unggah bertahap utuh', () => {
  const size = 13 * 1024 * 1024 + 77, bytes = Buffer.alloc(size, 'abcdefg'); let at = 0, done;
  const u = ok(E.call('uploadStart', { name: 'Laporan Besar 2024.pdf', size, mime: 'application/pdf' }, E.admin));
  while (!done) { const r = ok(E.call('uploadChunk', { id: u.id, offset: at, data: bytes.subarray(at, at + u.chunk).toString('base64') }, E.admin)); at = r.next; done = r.done && r.doc; }
  assert.strictEqual(done.tahun, '2024'); let got = [], next = 0;
  do { const r = ok(E.call('chunk', { id: done.id, offset: next }, E.admin)); got.push(Buffer.from(r.data, 'base64')); next = r.next; } while (next);
  assert.strictEqual(got.length, 3); assert(Buffer.concat(got).equals(bytes)); ok(E.call('sync', {}, E.admin));
  assert.strictEqual(E.c.read_('DOKUMEN').filter(d => d.nama === 'Laporan Besar 2024.pdf' && d.status === 'AKTIF').length, 1);
});
test('struktur folder arsip dan penempatan unggahan', () => {
  const f = E.g._.files, name = n => f.filter(x => x.name === n && /folder/.test(x.mimeType));
  ['01 Akademik', '02 Akreditasi', '03 Data Fakultas', '04 Survei dan Mutu', '05 Persuratan', 'Struktur Organisasi'].forEach(n => assert.strictEqual(name(n).length, 1, n));
  const before = f.length; E.c.setupSipadu(); assert.strictEqual(f.length, before);
  const up = n => { const u = ok(E.call('uploadStart', { name: n, size: 3, mime: 'application/pdf' }, E.admin)); return ok(E.call('uploadChunk', { id: u.id, offset: 0, data: 'YWJj' }, E.admin)).doc; };
  assert.strictEqual(up('Survei Alumni 2026.pdf').folder, 'ARSIP AKADEMIK FKIP UHO / 04 Survei dan Mutu / Survei'); assert(/99 Belum/.test(up('Foto.pdf').folder));
  ok(E.call('sync', {}, E.admin)); const d = E.c.read_('DOKUMEN').find(x => x.nama === 'Survei Alumni 2026.pdf'); assert.strictEqual(d.folder, 'ARSIP AKADEMIK FKIP UHO / 04 Survei dan Mutu / Survei');
  assert.strictEqual(E.c.classify_('Scan1.pdf', 'A / 04 Survei dan Mutu / Penjaminan Mutu').jenis, 'Penjaminan Mutu');
});
test('kiriman: terbatas isi, dapat dicabut, dapat kedaluwarsa', () => {
  const a = find('SK Penunjukan').id, b = find('PEDOMAN').id, s = ok(E.call('shareCreate', { ids: [a], days: 7, penerima: 'LPPMP' }, E.admin));
  const o = ok(E.call('shareOpen', { kode: s.kode })); assert.strictEqual(o.docs.length, 1); assert(!('folder' in o.docs[0]) && !('url' in o.docs[0]));
  ok(E.call('shareChunk', { kode: s.kode, id: a })); assert(!E.call('shareChunk', { kode: s.kode, id: b }).ok);
  assert.strictEqual(ok(E.call('shareList', {}, E.admin))[0].dibuka, 1);
  ok(E.call('shareRevoke', { kode: s.kode }, E.admin)); assert(!E.call('shareOpen', { kode: s.kode }).ok);
  const t = ok(E.call('shareCreate', { ids: [a], days: 1 }, E.admin)), real = Date.now; Date.now = () => real() + 2 * 86400000; const late = E.call('shareOpen', { kode: t.kode }); Date.now = real; assert(!late.ok);
});
test('email dengan lampiran', () => {
  ok(E.call('email', { ids: [find('SK_VISI').id], to: 'a@b.id, c@d.ac.id', subject: 'Uji', body: 'Isi', attach: true }, E.admin));
  assert.strictEqual(E.g._.mails[0].attachments[0].name, 'SK_VISI_MISI_FKIP_2025-2029.pdf'); assert(!E.call('email', { ids: [find('SK_VISI').id], to: 'salah' }, E.admin).ok);
});
test('pencarian isi, paket, dan ganti akun', () => {
  assert.deepStrictEqual(ok(E.call('inside', { query: 'cuti kuliah' }, E.admin)), [find('PEDOMAN AKADEMIK').id]);
  const p = ok(E.call('savePack', { nama: 'Paket A', dokumen: [find('SK_VISI').id] }, E.admin)); assert.strictEqual(ok(E.call('boot', {}, E.admin)).packs.length, 1); ok(E.call('deletePack', { id: p.id }, E.admin));
  const X = boot(); assert(!X.call('account', { role: 'viewer', username: 'baru', password: '1234567890', current: 'salah' }, X.admin).ok);
  ok(X.call('account', { role: 'viewer', username: 'baru', password: '1234567890', current: 'rahasia-admin' }, X.admin)); assert.strictEqual(X.call('boot', {}, X.viewer).code, 'LOGIN'); ok(X.call('boot', {}, X.admin));
  for (let i = 0; i < 8; i++) X.call('login', { username: 'baru', password: 'x' }); assert(/Terlalu banyak/.test(X.call('login', { username: 'baru', password: '1234567890' }).error));
});
test('pemindahan SIPADU 7', () => {
  const b = new E.g._.Book('v7'), A = b.insertSheet('ARSIP'), B = b.insertSheet('BERKAS'), id = i => 'V7FILE' + String(i).padStart(20, '0');
  const rows = [['ID', 'JUDUL'], ['A1', 'Road Map PkM FKIP 2025-2029', 2025, 'FKIP', 'Pengabdian kepada Masyarakat', 'ringkas', 'roadmap', 'PUBLIK', 2, '', '2026-11-09'], ['A2', 'Dihapus', 2025, 'FKIP', 'SDM', '', '', 'HAPUS', 1, '', '']];
  const f = [['KEY'], ['k1', 'A1', 1, 'lama.pdf', id(1), 'u', 'application/pdf', 5, 'upload', false, ''], ['k2', 'A1', 2, 'baru.pdf', id(2), 'u', 'application/pdf', 5, 'upload', false, ''], ['k3', 'A2', 1, 'x.pdf', id(3), 'u', 'application/pdf', 5, 'upload', false, '']];
  const pad = l => l.map(r => Array.from({ length: 11 }, (_, i) => r[i] == null ? '' : r[i]));
  A.getRange(1, 1, 3, 11).setValues(pad(rows)); B.getRange(1, 1, 4, 11).setValues(pad(f));
  assert.deepStrictEqual(ok(E.call('importV7', { url: b.id }, E.admin)), { added: 1, skipped: 0 });
  const d = E.c.read_('DOKUMEN').find(x => x.id === id(2)); assert.strictEqual(d.tahun, '2025-2029'); assert.strictEqual(d.akses, 'PUBLIK'); assert.strictEqual(ok(E.call('importV7', { url: b.id }, E.admin)).added, 0);
});
test('pengaturan tanpa kode', () => {
  const X = boot(), base = { nama: 'MyArsip', instansi: 'FKIP', moto: 'm', ttd: 't', hari: 30, permintaan: true, jenis: ['SK', 'Data Alumni'], unit: ['FKIP', 'PPKn'], sinonim: ['kaprodi = koordinator prodi', 'rusak'], logo: 'data:image/png;base64,' + 'A'.repeat(20000) };
  const r = ok(X.call('settings', base, X.admin)); assert(r.cfg.jenis.includes('Lainnya')); assert.deepStrictEqual(r.cfg.sinonim, ['kaprodi = koordinator prodi']);
  const p = ok(X.call('portal', {})); assert.strictEqual(p.nama, 'MyArsip'); assert.strictEqual(p.logo, base.logo); assert(!('jenis' in p));
  assert.strictEqual(X.c.classify_('Data Alumni PPKn 2025.xlsx').jenis, 'Data Alumni'); assert.strictEqual(X.c.classify_('Jadwal PGSD.pdf').jenis, 'Lainnya');
  assert(!X.call('settings', Object.assign({}, base, { logo: 'data:text/html;base64,AAAA' }), X.admin).ok); assert(!X.call('settings', base, X.viewer).ok);
  ok(X.call('settings', Object.assign({}, base, { logo: '', permintaan: false }), X.admin)); assert.strictEqual(ok(X.call('portal', {})).logo, ''); assert(!X.call('askSend', { nama: 'Budi', isi: 'SK 2026' }).ok);
});
test('permintaan dari luar: antrean sampai hasil', () => {
  const k = ok(E.call('askSend', { nama: '=Budi', asal: 'LPPMP', kontak: '0812', isi: '1. SK\n2. Jadwal' })).kode;
  assert.strictEqual(ok(E.call('boot', {}, E.admin)).asks.length, 1); assert(!('asks' in ok(E.call('boot', {}, E.viewer)))); assert.strictEqual(ok(E.call('askCheck', { kode: k.toLowerCase() })).status, 'BARU');
  const s = ok(E.call('shareCreate', { ids: [find('SK Penunjukan').id], days: 7, permintaan: k, catatan: 'Belum tersedia: Jadwal' }, E.admin)), c = ok(E.call('askCheck', { kode: k }));
  assert.strictEqual(c.status, 'SELESAI'); assert.strictEqual(c.kiriman, s.kode); assert(!('kontak' in c)); assert.strictEqual(ok(E.call('boot', {}, E.admin)).asks.length, 0);
  const z = ok(E.call('askSend', { nama: 'Ani', isi: 'Data lain' })).kode; ok(E.call('askClose', { kode: z }, E.admin)); assert.strictEqual(ok(E.call('askCheck', { kode: z })).status, 'DITUTUP'); assert(!E.call('askCheck', { kode: 'ABCDEF0123' }).ok); assert(!E.call('askList', {}, E.viewer).ok);
  let last; for (let i = 0; i < 31; i++) last = E.call('askSend', { nama: 'Spam', isi: 'spam spam' }); assert(/padat/.test(last.error));
});
test('pintu fetch dan kode acak', () => {
  assert(JSON.parse(E.c.doPost({ postData: { contents: '{rusak' } }).text).ok === false);
  assert(JSON.parse(E.c.doPost({ postData: { contents: JSON.stringify({ fn: 'boot', token: E.admin }) } }).text).ok);
  assert(/^[0-9a-f]{64}$/.test(E.c.random_(64)));
});
const idx = S.build(docs), top = (q, f) => { const r = S.search(idx, q, f); return { mode: r.mode, n: r.results.length, name: r.results[0] && r.results[0].doc.nama || '' }; };
test('pencarian: singkatan, salah ketik, spasi, tahun rentang', () => {
  [['sk pa 2026', 'SK Penunjukan Dosen Pembimbing Akademik FKIP 2026'], ['kaldik 2027', 'TAHUN 2026-2027'], ['roadmap pkm', 'ROAD MAP PENGABDIAN'], ['pedomn akademk', 'PEDOMAN AKADEMIK FKIP 2020'],
    ['survei kepuasan 2025.2', '2025.2_LAPORAN'], ['visi misi', 'SK_VISI'], ['rps micro teaching', 'RPS Microteaching'], ['mahasiswa aktif ganjil', 'Daftar Mahasiswa Aktif'], ['jadwal ppkn', 'PPKn']]
    .forEach(([q, w]) => { const r = top(q); assert(r.name.includes(w) && r.mode === 'tepat', q + ' > ' + r.mode + ' ' + r.name); });
  assert.strictEqual(top('zzzz qqqq').mode, 'kosong'); assert(top('', { tahun: '2027' }).n >= 3);
});
test('pemecahan pesan permintaan', () => {
  assert.deepStrictEqual(S.splitRequest('Assalamualaikum pak, mohon dikirim:\n1. SK pembimbing akademik 2026\n2) Kalender akademik\n- Rekap beban studi, S1\nTerima kasih'), ['SK pembimbing akademik 2026', 'Kalender akademik', 'Rekap beban studi, S1']);
  assert.deepStrictEqual(S.splitRequest('Tolong kirimkan data SK visi misi, kalender akademik 2026, dan jadwal kuliah PGSD.'), ['SK visi misi', 'kalender akademik 2026', 'jadwal kuliah PGSD']);
});
test('kecepatan pada 5.000 dokumen', () => {
  const many = Array.from({ length: 5000 }, (_, i) => Object.assign({}, docs[i % docs.length], { id: 'x' + i })), ix = S.build(many), t = Date.now(); S.search(ix, 'sk pembimbing akademik 2026'); S.search(ix, 'pedomn akademk');
  const ms = (Date.now() - t) / 2; console.log('     rata-rata ' + ms + ' ms per pencarian'); assert(ms < 400);
});
console.log(n + ' uji lulus');
