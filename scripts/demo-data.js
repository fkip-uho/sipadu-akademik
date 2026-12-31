/* Data contoh. Seluruh nama berkas bersifat ilustratif. */
(function (root) {
  var F = 'application/vnd.google-apps.folder', P = 'application/pdf', X = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', W = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var out = [], n = 0;
  function id(p) { return p + String(++n).padStart(24, '0'); }
  function folder(name, parent, fixed) { var i = fixed || id('F'); out.push({ id: i, name: name, mimeType: F, parents: [parent || 'root'], webViewLink: 'https://drive.google.com/drive/folders/' + i }); return i; }
  function file(name, parent, mime, size, day, text, open) { var i = id('D'); out.push({ id: i, name: name, mimeType: mime, parents: [parent], size: mime.indexOf('google-apps') > 0 ? undefined : String(size), modifiedTime: day + 'T03:00:00Z', webViewLink: 'https://drive.google.com/file/d/' + i + '/view', text: text || '', permissionIds: open ? ['anyoneWithLink'] : ['1'] }); return i; }
  var r = folder('Arsip Akademik FKIP', '', 'DEMOFOLDER0000000000000001');
  var sk = folder('SK Pembimbing Akademik', r), kal = folder('Kalender Akademik', r), sur = folder('Survei Kepuasan', r), rps = folder('RPS', r), ped = folder('Pedoman Akademik', r), rek = folder('Rekapan Beban Studi S1', r), jad = folder('Jadwal Kuliah', r), ren = folder('Rencana', r), ak = folder('Akreditasi', r);
  file('SK Penunjukan Dosen Pembimbing Akademik FKIP 2026.pdf', sk, P, 48200, '2026-09-02', 'menetapkan dosen pembimbing akademik mahasiswa angkatan 2026');
  file('SK Penunjukan Dosen Pembimbing Akademik FKIP 2025.pdf', sk, P, 45100, '2025-09-04');
  file('Rekap_Rasio_Pembimbing_Akademik_FKIP_UHO_2026.pdf', sk, P, 31400, '2026-12-01', '', true);
  file('PERATURAN REKTOR TENTANG KALENDER AKADEMIK UHO TAHUN 2026-2027.pdf', kal, P, 75500, '2026-08-01', '', true);
  file('PERATURAN REKTOR TENTANG KALENDER AKADEMIK UHO TAHUN 2025-2026.pdf', kal, P, 71200, '2025-08-01', '', true);
  file('2025.1_LAPORAN SURVEY KEPUASAN TERHADAP LAYANAN AKADEMIK.pdf', sur, P, 353300, '2026-02-10');
  file('2025.2_LAPORAN SURVEY KEPUASAN TERHADAP LAYANAN AKADEMIK.pdf', sur, P, 373200, '2026-08-10');
  file('2025.2_LAPORAN SURVEY KEPUASAN TERHADAP LAYANAN AKADEMIK_OK.pdf', sur, P, 373300, '2026-08-12');
  file('RPS Microteaching PBI 2026.xlsx', rps, X, 52100, '2026-08-20'); file('RPS Microteaching PBI 2026(1).xlsx', rps, X, 52100, '2026-08-21');
  file('RPS Teori Sastra Pendidikan Bahasa Indonesia 2026.xlsx', rps, X, 50900, '2026-08-19'); file('RPS Kalkulus Pendidikan Matematika 2026.docx', rps, W, 41200, '2026-08-18');
  file('PEDOMAN AKADEMIK FKIP 2020.pdf', ped, P, 146700, '2020-09-01', 'mahasiswa yang mengajukan cuti kuliah wajib melapor', true);
  file('Pedoman Penulisan Skripsi FKIP 2024.pdf', ped, P, 98700, '2024-03-01', '', true);
  file('REKAPAN BEBAN STUDI S1 2026.xlsx', rek, X, 22000, '2026-12-05'); file('Daftar Mahasiswa Aktif Semester Ganjil 2026', rek, 'application/vnd.google-apps.spreadsheet', 0, '2026-10-05');
  file('Jadwal Kuliah Semester Ganjil 2026 PGSD.pdf', jad, P, 18300, '2026-08-25'); file('Jadwal Kuliah Semester Ganjil 2026 PPKn.pdf', jad, P, 17900, '2026-08-25');
  file('ROAD MAP PENELITIAN FKIP 2025-2029.pdf', ren, P, 235600, '2025-11-09', '', true); file('ROAD MAP PENGABDIAN FKIP 2025-2029.pdf', ren, P, 257100, '2025-11-09', '', true);
  file('SK_VISI_MISI_FKIP_2025-2029.pdf', ren, P, 19100, '2025-11-26', '', true);
  file('LKPS Pendidikan Fisika 2025.docx', ak, W, 88400, '2025-06-10'); file('Surat Tugas Visitasi Akreditasi 2026.pdf', ak, P, 12400, '2026-05-02'); file('Scan0012.pdf', ak, P, 64000, '2026-05-03', 'berita acara yudisium');
  if (typeof module === 'object' && module.exports) module.exports = out; else root.DEMO_FILES = out;
})(typeof self !== 'undefined' ? self : this);
