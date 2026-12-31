/* SIPADU Akademik 8 - tampilan. Satu kode untuk GitHub Pages dan Google Apps Script. */
(function () {
  'use strict';
  var S = window.SipaduSearch, BOOT = window.SIPADU_BOOT || {}, CFG = window.SIPADU_CONFIG || {};
  var A = { token: '', keep: false, role: '', user: '', docs: [], byId: {}, version: '', packs: [], sources: [], jenis: [], unit: [], url: '',
    view: 'cari', q: '', filter: {}, limit: 50, sel: [], inside: null, need: null, needText: '', offline: false, shares: null, index: null, asks: [], ask: '', tab: 'berkas', cfg: null, portal: { nama: 'SIPADU Akademik', instansi: 'FKIP Universitas Halu Oleo', moto: 'Arsip dokumen akademik, akreditasi, dan data fakultas', ttd: 'Bagian Akademik FKIP Universitas Halu Oleo', hari: 7, permintaan: false, logo: '' }, last: null };
  var $ = function (id) { return document.getElementById(id); };
  var WEB = 'https:' + '/' + '/';

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ICONS = {
    cari: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', permintaan: '<path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h4"/>',
    paket: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>', kelola: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    unduh: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', kirim: '<path d="M20 4L3 11l7 3 3 7z"/><path d="M20 4l-10 10"/>',
    salin: '<path d="M9 9h11v11H9z"/><path d="M5 15H4V4h11v1"/>', bintang: '<path d="M12 4l2.5 5.2 5.5.7-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.7z"/>', tutup: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>'; }
  function size(n) { n = Number(n) || 0; return !n ? '' : n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
  function date(v) { var d = typeof v === 'number' ? new Date(v) : new Date(String(v).replace(' ', 'T')); return isNaN(d) ? '-' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); }
  // Bidang dibaca dari folder arsip utama, lalu dari jenis dokumennya.
  var BIDANG = [['Akademik', /\/ 01 Akademik/, 'SK|Surat Tugas|Kalender Akademik|Kurikulum|RPS|Jadwal|Pedoman|Peraturan|Rekap Data|Laporan'], ['Akreditasi', /\/ 02 Akreditasi/, 'Akreditasi|Sertifikat'],
    ['Data Fakultas', /\/ 03 Data Fakultas/, 'Rencana dan Road Map|Kerja Sama'], ['Survei dan Mutu', /\/ 04 Survei/, 'Survei|Penjaminan Mutu'], ['Persuratan', /\/ 05 Persuratan/, 'Surat|Berita Acara|Notulen|Formulir']];
  function bidang(d) {
    var hit = BIDANG.filter(function (b) { return b[1].test(d.folder); })[0] || BIDANG.filter(function (b) { return b[2].split('|').indexOf(d.jenis) >= 0; })[0];
    return hit ? hit[0] : '';
  }
  var MARK = '<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><path d="M5 12a4 4 0 0 1 4-4h10l5 5h15a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="#f1be65"/><circle cx="23" cy="25" r="6.5" fill="none" stroke="#0d2a4a" stroke-width="3"/><path d="M28 30l5 5" stroke="#0d2a4a" stroke-width="3.4" stroke-linecap="round"/></svg>';
  function logo() { return A.portal.logo ? '<img class="logo" alt="" src="' + esc(A.portal.logo) + '">' : MARK; }
  function kind(d) {
    var m = d.mime || '', e = (String(d.nama).match(/\.([a-z0-9]{2,4})$/i) || [])[1] || '';
    if (/pdf/.test(m)) return ['pdf', 'PDF'];
    if (/sheet|excel|csv/.test(m)) return ['xls', 'XLS'];
    if (/presentation|powerpoint/.test(m)) return ['ppt', 'PPT'];
    if (/word|document/.test(m)) return ['doc_', 'DOC'];
    return ['', (e || (/image/.test(m) ? 'IMG' : 'FILE')).toUpperCase()];
  }
  var toastTimer;
  function toast(msg, bad) { var t = $('toast'); var host = $('dialog').open ? $('dialog') : document.body; host.appendChild(t); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, bad ? 7000 : 3800); }

  /* ---------- Penyimpanan perangkat ---------- */
  function load(k) { try { return localStorage.getItem('sipadu8.' + k) || sessionStorage.getItem('sipadu8.' + k) || ''; } catch (e) { return ''; } }
  function save(k, v) { try { (A.keep ? localStorage : sessionStorage).setItem('sipadu8.' + k, v); } catch (e) { /* ruang penuh atau diblokir: aplikasi tetap berjalan daring */ } }
  function wipe() { ['token', 'keep', 'cache'].forEach(function (k) { try { localStorage.removeItem('sipadu8.' + k); sessionStorage.removeItem('sipadu8.' + k); } catch (e) { /* abaikan */ } }); }
  function saveCache() { if (A.keep) save('cache', JSON.stringify({ role: A.role, user: A.user, version: A.version, docs: A.docs, packs: A.packs, sources: A.sources, jenis: A.jenis, unit: A.unit, url: A.url, cfg: A.cfg, asks: A.asks, sinonim: A.sinonim })); }

  /* ---------- Komunikasi dengan Apps Script ---------- */
  function send(req) {
    if (window.SIPADU_DEMO) return window.SIPADU_DEMO(req);
    if (BOOT.gas) return new Promise(function (ok, no) { google.script.run.withSuccessHandler(ok).withFailureHandler(function () { no(new Error('Koneksi ke layanan terputus. Periksa internet lalu coba lagi.')); }).api(req); });
    if (!CFG.apiUrl) return Promise.reject(new Error('Alamat Web App belum diisi pada berkas config.js.'));
    // Tanpa header khusus agar browser tidak mengirim permintaan pendahuluan (preflight) yang tidak didukung Apps Script.
    return fetch(CFG.apiUrl, { method: 'POST', body: JSON.stringify(req), redirect: 'follow' }).then(function (r) { return r.json(); }).catch(function () { var e = new Error('Layanan tidak dapat dihubungi. Periksa internet, lalu coba lagi.'); e.net = true; throw e; });
  }
  function call(fn, args) {
    return send({ fn: fn, args: args || {}, token: A.token }).then(function (r) {
      if (r && r.ok) return r.data;
      var e = new Error(r && r.error || 'Permintaan belum berhasil.'); e.code = r && r.code;
      if (e.code === 'LOGIN' && A.token) { signOut(); loginView(e.message); }
      throw e;
    });
  }
  function busy(btn, text, promise) {
    var old = btn && btn.innerHTML;
    if (btn) { btn.disabled = true; btn.classList.add('busy'); if (text) btn.textContent = text; }
    return promise.catch(function (e) { toast(e.message, true); throw e; }).finally(function () { if (btn) { btn.disabled = false; btn.classList.remove('busy'); btn.innerHTML = old; } });
  }
  var quiet = function () { /* pesan galat sudah ditampilkan */ };

  function apply(d) {
    ['role', 'user', 'version', 'jenis', 'unit'].forEach(function (k) { A[k] = d[k] || A[k]; });
    A.url = d.url || A.url; A.packs = d.packs || A.packs; A.sources = d.sources || A.sources;
    A.cfg = d.cfg || A.cfg; A.asks = d.asks || A.asks; if (d.portal) setPortal(d.portal);
    if (d.sinonim) A.sinonim = d.sinonim; S.setSynonyms(A.sinonim);
    if (d.docs) A.docs = d.docs;
    reindex();
  }
  function setPortal(p) { A.portal = p; document.title = p.nama + ' ' + p.instansi; try { localStorage.setItem('sipadu8.portal', JSON.stringify(p)); } catch (e) { /* abaikan */ } }
  function reindex() {
    A.byId = {}; A.index = S.build(A.docs); var groups = {};
    A.docs.forEach(function (d) {
      A.byId[d.id] = d; d._b = bidang(d);
      d._g = S.norm(d.judul).replace(/\b(ok|final|revisi|rev|fix|baru|salinan|copy)\b/g, ' ').replace(/\s+/g, ' ').trim() + '|' + kind(d)[0];
      groups[d._g] = (groups[d._g] || 0) + 1;
    });
    A.docs.forEach(function (d) { d._n = groups[d._g]; });
    A.sel = A.sel.filter(function (id) { return A.byId[id]; });
  }
  function refresh() {
    return call('boot', { version: A.docs.length ? A.version : '' }).then(function (d) { A.offline = false; apply(d); saveCache(); render(); }).catch(function (e) {
      if (e.code === 'LOGIN') return;
      if (A.docs.length) { A.offline = true; render(); } else loginView(e.message);
    });
  }

  /* ---------- Masuk ---------- */
  function front(tab, body) {
    $('tray').hidden = true; var p = A.portal, t = [['masuk', 'Masuk'], ['minta', 'Minta data'], ['cek', 'Cek permintaan']];
    $('app').innerHTML = '<div class="login"><div class="panel">' + logo() + '<h1>' + esc(p.nama) + '</h1><p class="sub">' + esc(p.moto) + '<br>' + esc(p.instansi) + '</p>' + (p.permintaan ? '<div class="tabs" role="group" aria-label="Pilihan layanan">' + t.map(function (x) { return '<button data-act="front" data-v="' + x[0] + '" aria-pressed="' + (x[0] === tab) + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + body + '</div></div>';
  }
  function frontForm(id, text, fn) { $(id).onsubmit = function (e) { e.preventDefault(); var f = e.target, err = f.querySelector('.err'); err.hidden = true; busy(f.querySelector('button'), text, fn(f)).catch(function (x) { err.textContent = x.message; err.hidden = false; }); }; }
  var ERR = '<p class="err" role="alert" hidden></p>';
  function askView() {
    front('minta', '<form id="askForm"><label class="field"><span>Nama</span><input name="nama" autocomplete="name" maxlength="80" required></label><label class="field"><span>Unit atau instansi</span><input name="asal" autocomplete="organization" maxlength="100"></label><label class="field"><span>Nomor WhatsApp atau email</span><input name="kontak" maxlength="80"></label><label class="field"><span>Data yang diperlukan</span><textarea name="isi" maxlength="2000" placeholder="1. SK pembimbing akademik 2026&#10;2. Kalender akademik 2026-2027" required></textarea><small>Tulis satu data per baris</small></label>' + ERR + '<button class="btn primary">Kirim permintaan</button></form>');
    frontForm('askForm', 'Mengirim...', function (f) { return call('askSend', { nama: f.nama.value, asal: f.asal.value, kontak: f.kontak.value, isi: f.isi.value }).then(function (r) { front('minta', '<div class="note"><b>Permintaan diterima</b><br>Simpan kode ini untuk memeriksa hasilnya.</div><p class="code">' + esc(r.kode) + '</p><button class="btn" id="codeCopy">Salin kode</button>'); $('codeCopy').onclick = function () { copy(r.kode, 'Kode disalin'); }; }); });
  }
  function checkView() {
    front('cek', '<form id="checkForm"><label class="field"><span>Kode permintaan</span><input name="kode" maxlength="10" autocapitalize="characters" autocomplete="off" required></label>' + ERR + '<button class="btn primary">Periksa</button></form><div id="checkOut" aria-live="polite"></div>');
    frontForm('checkForm', 'Memeriksa...', function (f) { $('checkOut').innerHTML = ''; return call('askCheck', { kode: f.kode.value.trim() }).then(function (r) {
      var t = { BARU: 'Sedang disiapkan', SELESAI: 'Data sudah tersedia', DITUTUP: 'Permintaan ditutup' }[r.status];
      $('checkOut').innerHTML = '<div class="note" style="margin-top:16px"><b>' + t + '</b><br>Dikirim ' + date(r.dibuat) + (r.catatan ? '<br>' + esc(r.catatan) : '') + '</div>' + (r.kiriman ? '<button class="btn primary" id="getAsk">Buka dan unduh</button>' : '');
      if ($('getAsk')) $('getAsk').onclick = function () { receive(r.kiriman); };
    }); });
  }
  function loginView(msg) {
    front('masuk', '<form id="loginForm">' +
      '<label class="field"><span>Username</span><input name="u" autocomplete="username" autocapitalize="none" required></label>' +
      '<label class="field"><span>Password</span><input name="p" type="password" autocomplete="current-password" required></label>' +
      '<label class="check"><input type="checkbox" name="r"><span>Ingat perangkat ini selama 30 hari<br><small class="muted">Daftar arsip ikut tersimpan sehingga pencarian tetap berjalan tanpa internet. Jangan dicentang di komputer bersama.</small></span></label>' +
      '<p class="err" role="alert"' + (msg ? '' : ' hidden') + '>' + esc(msg) + '</p><button class="btn primary">Masuk</button></form>');
    $('loginForm').onsubmit = function (e) {
      e.preventDefault(); var f = e.target, err = f.querySelector('.err'); err.hidden = true;
      busy(f.querySelector('button'), 'Memeriksa akun...', call('login', { username: f.u.value, password: f.p.value, remember: f.r.checked })).then(function (d) {
        A.token = d.token; A.keep = f.r.checked; save('token', d.token); save('keep', A.keep ? '1' : '');
        $('app').innerHTML = '<p class="boot busy">Menyiapkan daftar arsip...</p>'; return refresh();
      }).catch(function (x) { err.textContent = x.message; err.hidden = false; });
    };
  }
  function signOut() { A.token = ''; A.docs = []; A.version = ''; A.sel = []; A.packs = []; A.sources = []; A.need = null; wipe(); if ($('dialog').open) $('dialog').close(); }

  /* ---------- Kerangka ---------- */
  var TITLES = { cari: 'Cari', permintaan: 'Permintaan', paket: 'Paket', kelola: 'Kelola' };
  function admin() { return A.role === 'admin'; }
  function render() {
    var views = admin() ? ['cari', 'permintaan', 'paket', 'kelola'] : ['cari', 'permintaan'];
    if (views.indexOf(A.view) < 0) A.view = 'cari';
    $('app').innerHTML = '<div class="shell"><nav class="side" aria-label="Menu utama"><div class="brand">' + logo() + '<span>' + esc(A.portal.nama) + '<small>' + esc(A.portal.instansi) + '</small></span></div>' +
      views.map(function (v) { return '<button class="nav" data-act="view" data-v="' + v + '"' + (A.view === v ? ' aria-current="page"' : '') + '>' + ic(v) + '<span>' + TITLES[v] + (v === 'permintaan' && A.asks.length ? ' <i class="num">' + A.asks.length + '</i>' : '') + '</span></button>'; }).join('') +
      '<div class="foot">' + esc(A.user) + '<br><button data-act="logout">Keluar</button></div></nav><main id="main"></main></div>';
    ({ cari: searchView, permintaan: needView, paket: packView, kelola: manageView })[A.view]();
    if (A.offline) $('main').insertAdjacentHTML('afterbegin', '<p class="offline">Sedang luring. Pencarian memakai daftar arsip yang tersimpan di perangkat. Unduh dan kirim memerlukan internet.</p>');
    tray();
  }

  /* ---------- Cari ---------- */
  function select(id, label, list, value) { return '<select data-filter="' + id + '" aria-label="' + label + '"><option value="">' + label + '</option>' + list.map(function (x) { return '<option' + (String(x) === String(value || '') ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>'; }
  function used(k) { var o = {}; A.docs.forEach(function (d) { if (d[k]) o[d[k]] = 1; }); return Object.keys(o).sort(); }
  function searchView() {
    var years = {}; A.docs.forEach(function (d) { S.yearsOf(d.tahun).forEach(function (y) { years[y] = 1; }); });
    var chip = function (k, t) { return '<button class="chip" data-act="chip" data-k="' + k + '" aria-pressed="' + !!A.filter[k] + '">' + t + '</button>'; };
    $('main').innerHTML = '<div class="searchbox"><label>' + ic('cari') + '<input id="q" type="search" placeholder="Cari dokumen, misalnya: sk pembimbing akademik 2026" aria-label="Cari dokumen" autocomplete="off" value="' + esc(A.q) + '"></label></div>' +
      '<div class="filters">' + chip('pin', 'Disematkan') + select('bidang', 'Bidang', used('_b'), A.filter.bidang) + select('jenis', 'Jenis', used('jenis'), A.filter.jenis) + select('tahun', 'Tahun', Object.keys(years).sort().reverse(), A.filter.tahun) + select('unit', 'Unit', used('unit'), A.filter.unit) +
      (admin() ? chip('rapikan', 'Perlu dirapikan') + chip('ganda', 'Kemungkinan ganda') : '') + '</div><div id="results"></div>';
    var q = $('q'), timer;
    q.oninput = function () { A.q = q.value; A.inside = null; A.limit = 50; clearTimeout(timer); timer = setTimeout(results, 60); };
    if (window.matchMedia('(min-width:801px)').matches) q.focus();
    results();
  }
  function found() {
    if (A.inside) return { results: A.inside.map(function (id) { return A.byId[id]; }).filter(Boolean).map(function (d) { return { doc: d }; }), mode: 'isi', corrected: [] };
    var r = S.search(A.index, A.q, A.filter);
    if (A.filter.rapikan) r.results = r.results.filter(function (x) { return !x.doc.tahun || x.doc.jenis === 'Lainnya'; });
    if (A.filter.ganda) { r.results = r.results.filter(function (x) { return x.doc._n > 1; }); r.results.sort(function (a, b) { return a.doc._g.localeCompare(b.doc._g) || String(b.doc.diubah).localeCompare(a.doc.diubah); }); }
    else if (r.mode === 'semua') r.results.sort(function (a, b) { return (b.doc.pin ? 1 : 0) - (a.doc.pin ? 1 : 0) || String(b.doc.diubah).localeCompare(String(a.doc.diubah)); });
    return r;
  }
  function metaLine(d) { return [d.jenis, d.tahun + (d.semester ? ' ' + d.semester : ''), d.unit, size(d.ukuran)].filter(Boolean).map(esc).join(' · '); }
  function docRow(d) {
    var k = kind(d), on = A.sel.indexOf(d.id) >= 0;
    return '<div class="doc' + (on ? ' sel' : '') + '" data-id="' + esc(d.id) + '"><input type="checkbox" data-act="sel"' + (on ? ' checked' : '') + ' aria-label="Pilih ' + esc(d.judul) + '"><span class="kind ' + k[0] + '">' + esc(k[1]) + '</span>' +
      '<button class="open" data-act="open"><b>' + esc(d.judul) + '</b><span>' + metaLine(d) + (admin() && d.akses === 'PUBLIK' ? ' <i class="tag pub" style="font-style:normal">Publik</i>' : '') + (d._n > 1 ? ' <i class="tag" style="font-style:normal">' + d._n + ' versi</i>' : '') + '</span></button>' +
      '<div class="acts">' + (admin() ? '<button class="icon opt' + (d.pin ? ' on' : '') + '" data-act="pin" title="' + (d.pin ? 'Lepas sematan' : 'Sematkan') + '" aria-label="' + (d.pin ? 'Lepas sematan' : 'Sematkan') + '">' + ic('bintang') + '</button>' : '') +
      '<button class="icon opt" data-act="copy" title="Salin tautan Drive" aria-label="Salin tautan Drive">' + ic('salin') + '</button><button class="icon" data-act="down" title="Unduh" aria-label="Unduh">' + ic('unduh') + '</button>' +
      (admin() ? '<button class="icon" data-act="send1" title="Kirim" aria-label="Kirim">' + ic('kirim') + '</button>' : '') + '</div></div>';
  }
  function results() {
    var box = $('results'); if (!box) return;
    var r = found(), list = r.results, info = '';
    A.last = list;
    if (r.mode === 'isi') info = list.length + ' dokumen memuat “' + esc(A.q) + '” di dalam isinya';
    else if (r.mode === 'terdekat') info = 'Tidak ada yang memuat semua kata. Ini ' + list.length + ' yang paling mendekati';
    else info = list.length + ' dokumen' + (r.corrected.length ? ', memakai ejaan “' + esc(r.corrected.map(function (c) { return c.to; }).join(', ')) + '”' : '');
    var filtered = A.q || Object.keys(A.filter).some(function (k) { return A.filter[k]; });
    var deep = A.q.trim().length >= 3 && r.mode !== 'isi' ? '<button class="btn small" data-act="inside">Cari di dalam isi dokumen</button>' : '';
    var html = '<div class="status"><span aria-live="polite">' + info + '</span><span class="row">' + deep + (filtered ? '<button class="btn small" data-act="reset">Hapus pencarian</button>' : '') + '</span></div>';
    if (!filtered && A.docs.length) html = '<div class="areas">' + BIDANG.map(function (b) { return '<button data-act="area" data-v="' + b[0] + '"><b>' + b[0] + '</b><span>' + A.docs.filter(function (d) { return d._b === b[0]; }).length + ' dokumen</span></button>'; }).join('') + '</div>' + html;
    if (list.length) html += '<div class="list">' + list.slice(0, A.limit).map(function (x) { return docRow(x.doc); }).join('') + '</div>' + (list.length > A.limit ? '<p style="text-align:center;margin-top:14px"><button class="btn" data-act="more">Tampilkan lebih banyak</button></p>' : '');
    else if (!A.docs.length) html += '<div class="list empty"><h3>Arsip masih kosong</h3><p>' + (admin() ? 'Daftarkan folder Google Drive yang sudah Anda pakai. Isinya langsung terbaca tanpa mengisi formulir satu per satu.' : 'Pengelola belum membagikan dokumen untuk akun ini.') + '</p>' + (admin() ? '<button class="btn primary" data-act="view" data-v="kelola">Daftarkan folder</button>' : '') + '</div>';
    else html += '<div class="list empty"><h3>Belum ditemukan</h3><p>Coba kata yang lebih singkat, hapus filter, atau cari di dalam isi dokumen.</p></div>';
    box.innerHTML = html;
  }

  /* ---------- Permintaan ---------- */
  function needView() {
    $('main').innerHTML = '<h1 class="title">Jawab permintaan data</h1><p class="lead">Tempel pesan permintaan apa adanya. Setiap data yang diminta dicarikan dokumennya sekaligus.</p>' +
      '<label class="field"><span>Pesan permintaan</span><textarea id="needText" placeholder="Contoh:&#10;1. SK pembimbing akademik 2026&#10;2. Kalender akademik 2026-2027&#10;3. Laporan survei kepuasan 2025.2">' + esc(A.needText) + '</textarea></label><div class="row" style="margin-bottom:20px"><button class="btn primary" data-act="match">Carikan dokumen</button>' + (A.need ? '<button class="btn" data-act="needclear">Kosongkan</button>' : '') + '</div><div id="needs"></div>' + (admin() && !A.need ? askQueue() : '');
    $('needText').oninput = function () { A.needText = this.value; };
    if (A.need) needList();
  }
  function askQueue() {
    if (!A.asks.length) return A.cfg && A.cfg.permintaan ? '<section class="card"><h2>Permintaan masuk</h2><p style="margin:0">Belum ada permintaan baru. Bagikan tautan formulir dari menu Kelola, bagian Pengaturan.</p></section>' : '';
    return '<section class="card"><h2>Permintaan masuk</h2>' + A.asks.slice().reverse().map(function (x) {
      return '<div class="item" data-id="' + esc(x.kode) + '"><div><b>' + esc(x.nama) + (x.asal ? ', ' + esc(x.asal) : '') + '</b><small>' + date(x.dibuat) + (x.kontak ? ' · ' + esc(x.kontak) : '') + '</small><div style="white-space:pre-line;margin-top:5px">' + esc(x.isi) + '</div></div><div class="row"><button class="btn small primary" data-act="asktake">Carikan dokumen</button><button class="btn small danger" data-act="askclose">Tutup</button></div></div>';
    }).join('') + '</section>';
  }
  function matchNeeds() {
    var items = S.splitRequest(A.needText);
    if (!items.length && A.ask) items = [A.needText.slice(0, 200)];
    if (!items.length) { toast('Tulis atau tempel dahulu data yang diminta.', true); return; }
    A.sel = [];
    A.need = items.map(function (t) {
      var r = S.search(A.index, t), c = r.results.slice(0, 4).map(function (x) { return x.doc.id; });
      // Hanya kecocokan penuh yang langsung dipilih. Yang mendekati menunggu keputusan pengguna.
      if (r.mode === 'tepat' && c[0] && A.sel.indexOf(c[0]) < 0) A.sel.push(c[0]);
      return { text: t, ids: c, mode: r.mode };
    });
    needView(); tray();
  }
  function needList() {
    var from = A.asks.filter(function (x) { return x.kode === A.ask; })[0];
    $('needs').innerHTML = (from ? '<p class="note">Menjawab permintaan ' + esc(from.nama) + (from.asal ? ', ' + esc(from.asal) : '') + '. Hasilnya otomatis muncul pada kode ' + esc(from.kode) + '.</p>' : '') + A.need.map(function (n, i) {
      var picked = n.ids.some(function (id) { return A.sel.indexOf(id) >= 0; });
      return '<section class="need"><h3>' + (i + 1) + '. ' + esc(n.text) + '<span class="' + (picked ? 'ok">Siap' : n.ids.length ? 'maybe">Periksa pilihan' : 'no">Belum ada') + '</span></h3>' +
        n.ids.map(function (id) { var d = A.byId[id]; return d ? '<label><input type="checkbox" data-act="needsel" data-id="' + esc(id) + '"' + (A.sel.indexOf(id) >= 0 ? ' checked' : '') + '><span>' + esc(d.judul) + '<small>' + metaLine(d) + '</small></span></label>' : ''; }).join('') +
        '<div class="foot"><button class="btn small" data-act="needfind" data-i="' + i + '">Cari sendiri</button></div></section>';
    }).join('');
  }

  /* ---------- Paket ---------- */
  function packView() {
    $('main').innerHTML = '<h1 class="title">Paket dokumen</h1><p class="lead">Kumpulan dokumen yang sering diminta bersamaan, misalnya berkas akreditasi. Kirim ulang tanpa mencari lagi.</p>' +
      (A.packs.length ? '<div class="card">' + A.packs.map(function (p) {
        var n = p.dokumen.filter(function (id) { return A.byId[id]; }).length;
        return '<div class="item" data-id="' + esc(p.id) + '"><div><b>' + esc(p.nama) + '</b><small>' + n + ' dokumen' + (n < p.dokumen.length ? ', ' + (p.dokumen.length - n) + ' tidak lagi tersedia' : '') + '</small></div><div class="row"><button class="btn small primary" data-act="packuse">Pilih isinya</button><button class="btn small danger" data-act="packdel">Hapus</button></div></div>';
      }).join('') + '</div>' : '<div class="list empty"><h3>Belum ada paket</h3><p>Centang beberapa dokumen di halaman Cari, lalu tekan Simpan paket.</p><button class="btn" data-act="view" data-v="cari">Buka pencarian</button></div>');
  }

  /* ---------- Kelola ---------- */
  function manageView() {
    $('main').innerHTML = '<h1 class="title">Kelola arsip</h1><p class="lead">' + A.docs.length + ' dokumen tercatat. Folder sumber diperiksa ulang otomatis setiap pagi.</p><div class="tabs" role="group" aria-label="Bagian pengelolaan">' + [['berkas', 'Folder dan berkas'], ['kiriman', 'Kiriman'], ['pengaturan', 'Pengaturan'], ['akun', 'Akun']].map(function (x) { return '<button data-act="tab" data-v="' + x[0] + '" aria-pressed="' + (A.tab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div data-pane="berkas">' +
      '<section class="card"><h2>Folder sumber</h2><p>Semua berkas di dalam folder dan subfoldernya masuk ke pencarian. Berkas asli tidak dipindahkan.</p>' +
      '<form id="srcForm"><label class="field"><span>Tautan folder Google Drive</span><input name="url" inputmode="url" required></label><label class="field"><span>Akses dokumen baru</span><select name="akses"><option value="INTERNAL">Internal, hanya pengelola</option><option value="PUBLIK">Publik, terlihat oleh akun penelusur</option></select></label><button class="btn primary">Tambahkan folder</button></form>' +
      '<div style="margin-top:16px">' + A.sources.map(function (s) { return '<div class="item" data-id="' + esc(s.id) + '"><div><b>' + esc(s.nama) + '</b><small>' + esc(s.jumlah || 0) + ' berkas · ' + (s.akses === 'PUBLIK' ? 'Publik' : 'Internal') + ' · ' + (s.sinkron ? 'diperiksa ' + date(s.sinkron) : 'belum diperiksa') + '</small></div><div class="row"><a class="btn small" target="_blank" rel="noopener" href="' + esc(s.url) + '">Buka</a>' + (s.bawaan ? '' : '<button class="btn small danger" data-act="srcdel">Lepas</button>') + '</div></div>'; }).join('') + '</div>' +
      '<div class="row" style="margin-top:12px"><button class="btn" data-act="sync">Periksa semua folder sekarang</button></div></section>' +
      '<section class="card"><h2>Tambah berkas</h2><p>Berkas disimpan ke folder arsip yang sesuai jenisnya. Judul, jenis, tahun, dan unit dibaca dari nama berkas. Anda dapat memperbaikinya setelah berkas masuk.</p><div class="drop" id="drop"><label>Tarik berkas ke sini atau pilih dari perangkat<br><br><input type="file" id="files" multiple></label></div><div id="upstate" aria-live="polite"></div>' +
      '<form id="linkForm" class="row"><input name="url" aria-label="Tautan berkas Google Drive" placeholder="Atau tempel tautan satu berkas Google Drive" style="flex:1 1 260px;width:auto" required><button class="btn">Tambahkan tautan</button></form></section>' +
      '</div><div data-pane="kiriman"><section class="card"><h2>Riwayat kiriman</h2><p>Tautan yang pernah dibuat, berapa kali dibuka, dan kapan berakhir.</p><div id="shares"><button class="btn" data-act="shares">Tampilkan riwayat</button></div></section></div><div data-pane="pengaturan">' + settingsCard() + '</div><div data-pane="akun">' +
      '<section class="card"><h2>Akun</h2><p>Akun penelusur hanya melihat dokumen Publik. Mengganti password mengakhiri semua sesi akun tersebut.</p><form id="accForm"><div class="two"><label class="field"><span>Akun yang diganti</span><select name="role"><option value="admin">Pengelola</option><option value="viewer">Penelusur</option></select></label><label class="field"><span>Username baru</span><input name="username" autocomplete="off" required></label><label class="field"><span>Password baru</span><input name="password" type="password" minlength="10" autocomplete="new-password" required><small>Minimal 10 karakter</small></label><label class="field"><span>Password pengelola saat ini</span><input name="current" type="password" autocomplete="current-password" required></label></div><button class="btn">Simpan akun</button></form></section>' +
      '<section class="card"><h2>Pindahkan arsip SIPADU 7</h2><p>Tempel tautan spreadsheet basis data yang lama. Data lama tidak diubah.</p><form id="v7Form" class="row"><input name="url" aria-label="Tautan spreadsheet SIPADU 7" style="flex:1 1 260px;width:auto" required><button class="btn">Pindahkan</button></form></section><button class="btn" data-act="logout">Keluar dari aplikasi</button></div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-pane]'), function (x) { x.hidden = x.dataset.pane !== A.tab; });
    bindSettings();
    if (A.tab === 'kiriman') ACT.shares(document.querySelector('[data-act=shares]'));
    form('srcForm', 'Membaca isi folder...', function (f) { return call('addSource', { url: f.url.value, akses: f.akses.value }).then(syncDone); });
    form('linkForm', 'Memeriksa...', function (f) { return call('addLink', { url: f.url.value }).then(function (d) { toast('Ditambahkan: ' + d.nama); return refresh(); }); });
    form('v7Form', 'Memindahkan...', function (f) { return call('importV7', { url: f.url.value }).then(function (d) { toast(d.added + ' berkas dipindahkan' + (d.skipped ? ', ' + d.skipped + ' sudah ada' : '')); return refresh(); }); });
    form('accForm', 'Menyimpan...', function (f) { return call('account', { role: f.role.value, username: f.username.value, password: f.password.value, current: f.current.value }).then(function (d) { if (d.relogin) { signOut(); loginView('Akun diperbarui. Masuk dengan password baru.'); } else { f.reset(); toast('Akun penelusur diperbarui'); } }); });
    var drop = $('drop');
    $('files').onchange = function () { upload(this.files); };
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = function () { drop.classList.remove('over'); };
    drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('over'); upload(e.dataTransfer.files); };
  }
  function settingsCard() {
    var c = A.cfg || {}, p = A.portal, area = function (n, t, v, h) { return '<label class="field"><span>' + t + '</span><textarea name="' + n + '">' + esc((v || []).join('\n')) + '</textarea><small>' + h + '</small></label>'; };
    var inp = function (n, t, v, m) { return '<label class="field"><span>' + t + '</span><input name="' + n + '" maxlength="' + m + '" value="' + esc(v) + '" required></label>'; };
    return '<form id="cfgForm"><section class="card"><h2>Tampilan</h2><p>Perubahan langsung berlaku tanpa mengubah kode.</p><div class="row" style="margin-bottom:14px"><span class="logobox" id="logoBox">' + logo() + '</span><label class="field" style="margin:0"><span>Logo</span><input type="file" id="logoFile" accept="image/png,image/jpeg,image/webp"></label><button type="button" class="btn small" id="logoReset">Pakai logo bawaan</button></div><div class="two">' + inp('nama', 'Nama aplikasi', p.nama, 40) + inp('instansi', 'Nama instansi', p.instansi, 80) + '</div>' + inp('moto', 'Keterangan di halaman depan', p.moto, 140) + '</section>' +
      '<section class="card"><h2>Permintaan dan kiriman</h2><label class="check"><input type="checkbox" name="permintaan"' + (p.permintaan ? ' checked' : '') + '><span>Buka formulir permintaan data di halaman depan<br><small class="muted">Siapa pun dapat mengirim permintaan. Dokumen hanya diberikan setelah Anda menyiapkan kirimannya.</small></span></label><div class="row" style="margin-bottom:14px"><button type="button" class="btn small" id="askLink">Salin tautan formulir</button></div><div class="two">' + inp('ttd', 'Penutup pesan', p.ttd, 120) + '<label class="field"><span>Masa berlaku tautan bawaan</span><select name="hari">' + dayOptions(p.hari) + '</select></label></div></section>' +
      '<section class="card"><h2>Daftar pilihan</h2><p>Tulis satu per baris. Jenis dan unit baru langsung dikenali bila namanya tertulis pada nama berkas.</p><div class="two">' + area('jenis', 'Jenis dokumen', c.jenis, 'Lainnya selalu tersedia') + area('unit', 'Unit', c.unit, 'Baris pertama dipakai bila unit tidak dikenali') + '</div>' + area('sinonim', 'Istilah yang sama', c.sinonim, 'Contoh: kaprodi = ketua program studi, koordinator prodi') + '</section><button class="btn primary">Simpan pengaturan</button></form>';
  }
  function bindSettings() {
    var picked = null;
    $('askLink').onclick = function () { copy(baseUrl() + '?p=minta', 'Tautan formulir disalin'); };
    $('logoReset').onclick = function () { picked = ''; $('logoBox').innerHTML = MARK; };
    $('logoFile').onchange = function () {
      var f = this.files[0]; if (!f) return; var u = URL.createObjectURL(f), img = new Image();
      img.onerror = function () { toast('Gambar tidak dapat dibaca.', true); };
      img.onload = function () { var n = 160, k = Math.min(n / img.width, n / img.height), c = document.createElement('canvas'); c.width = n; c.height = n; c.getContext('2d').drawImage(img, (n - img.width * k) / 2, (n - img.height * k) / 2, img.width * k, img.height * k); picked = c.toDataURL('image/png'); if (picked.length > 80000) picked = c.toDataURL('image/webp', 0.85); $('logoBox').innerHTML = '<img class="logo" alt="" src="' + picked + '">'; URL.revokeObjectURL(u); };
      img.src = u;
    };
    form('cfgForm', 'Menyimpan...', function (f) {
      var lines = function (n) { return f[n].value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }, o = { permintaan: f.permintaan.checked, hari: f.hari.value, jenis: lines('jenis'), unit: lines('unit'), sinonim: lines('sinonim') };
      ['nama', 'instansi', 'moto', 'ttd'].forEach(function (k) { o[k] = f[k].value; }); if (picked != null) o.logo = picked;
      return call('settings', o).then(function (r) { apply({ cfg: r.cfg, portal: r.portal, jenis: r.cfg.jenis, unit: r.cfg.unit, sinonim: r.cfg.sinonim }); saveCache(); render(); toast('Pengaturan disimpan'); });
    });
  }
  function form(id, text, fn) { $(id).onsubmit = function (e) { e.preventDefault(); busy(e.target.querySelector('button'), text, fn(e.target)).catch(quiet); }; }
  function syncDone(r) { toast(r.problems.length ? r.problems.join('. ') : r.added + ' dokumen baru, ' + r.updated + ' berubah, ' + r.missing + ' tidak ditemukan', r.problems.length > 0); return refresh(); }

  var uploading = false;
  function upload(files) {
    files = Array.prototype.slice.call(files || []);
    if (!files.length || uploading) return;
    uploading = true; var ok = 0, bad = [], state = $('upstate');
    var say = function (t) { state.innerHTML = '<p class="note">' + esc(t) + '</p>'; };
    files.reduce(function (p, f, i) {
      return p.then(function () {
        say('Mengunggah ' + (i + 1) + ' dari ' + files.length + ': ' + f.name);
        return call('uploadStart', { name: f.name, size: f.size, mime: f.type }).then(function (u) {
          var step = function (at) {
            return base64(f.slice(at, at + u.chunk)).then(function (b) { return call('uploadChunk', { id: u.id, offset: at, data: b }); }).then(function (r) {
              if (r.done) { ok++; return; }
              say('Mengunggah ' + (i + 1) + ' dari ' + files.length + ': ' + f.name + ' (' + Math.round(r.next / f.size * 100) + '%)'); return step(r.next);
            });
          };
          return step(0);
        }).catch(function (e) { bad.push(f.name + ': ' + e.message); });
      });
    }, Promise.resolve()).then(function () { return refresh(); }).then(function () {
      uploading = false; if (!A.token) return;
      var html = '<p class="note' + (bad.length ? ' warn' : '') + '">' + ok + ' berkas masuk ke arsip.' + (bad.length ? ' Belum berhasil: ' + esc(bad.join('; ')) : '') + '</p>';
      if ($('upstate')) $('upstate').innerHTML = html;
    });
  }
  function base64(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = function () { no(new Error('Berkas tidak dapat dibaca dari perangkat.')); }; r.readAsDataURL(blob); }); }
  function shareListView() {
    $('shares').innerHTML = A.shares.length ? A.shares.map(function (s) {
      return '<div class="item" data-id="' + esc(s.kode) + '"><div><b>' + esc(s.judul) + '</b><small>' + (s.penerima ? 'Kepada ' + esc(s.penerima) + ' · ' : '') + s.jumlah + ' dokumen · dibuka ' + s.dibuka + ' kali · ' + (s.aktif ? 'berlaku sampai ' + date(s.sampai) : 'sudah berakhir') + '</small></div>' + (s.aktif ? '<div class="row"><button class="btn small" data-act="sharecopy">Salin tautan</button><button class="btn small danger" data-act="sharestop">Cabut</button></div>' : '') + '</div>';
    }).join('') : '<p class="muted">Belum ada kiriman.</p>';
  }

  /* ---------- Baki pilihan ---------- */
  function tray() {
    var t = $('tray'), n = A.sel.length; t.hidden = !n || !A.token; if (!n) return;
    t.innerHTML = '<b>' + n + ' dokumen dipilih</b>' + (admin() ? '<button class="btn primary" data-act="send">' + ic('kirim') + 'Kirim</button>' : '') + '<button class="btn" data-act="zip">' + ic('unduh') + (n > 1 ? 'Unduh ZIP' : 'Unduh') + '</button>' +
      (admin() ? '<button class="btn" data-act="pack">Simpan paket</button><button class="btn" data-act="bulk">Ubah</button>' : '<button class="btn" data-act="copysel">Salin tautan</button>') + '<button class="btn" data-act="clear">Batal</button>';
  }
  function pick(id, on) { A.sel = A.sel.filter(function (x) { return x !== id; }); if (on) A.sel.push(id); tray(); }

  /* ---------- Dialog ---------- */
  function dialog(title, body, wide) {
    var d = $('dialog'); d.className = wide ? 'wide' : '';
    d.innerHTML = '<div class="dhead"><h2>' + esc(title) + '</h2><button class="icon" data-act="close" aria-label="Tutup">' + ic('tutup') + '</button></div><div class="dbody">' + body + '</div>';
    if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  function closeDialog() { var t = $('toast'); document.body.appendChild(t); $('dialog').close(); $('dialog').innerHTML = ''; }

  function openDoc(d) {
    var opt = function (list, v) { return list.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); };
    var b = '<div class="row" data-id="' + esc(d.id) + '">' + (admin() ? '<button class="btn primary" data-act="send1">' + ic('kirim') + 'Kirim</button>' : '') + '<button class="btn" data-act="down">' + ic('unduh') + 'Unduh</button><button class="btn" data-act="copy">' + ic('salin') + 'Salin tautan</button><a class="btn" target="_blank" rel="noopener" href="' + esc(d.url) + '">Buka di Drive</a></div>' +
      '<iframe class="preview" title="Pratinjau dokumen" loading="lazy" src="' + (window.SIPADU_DEMO ? 'about:blank' : WEB + 'drive.google.com/file/d/' + encodeURIComponent(d.id) + '/preview') + '"></iframe>' +
      '<dl class="meta"><dt>Keterangan</dt><dd>' + metaLine(d) + '</dd><dt>Nama berkas</dt><dd>' + esc(d.nama) + '</dd><dt>Folder</dt><dd>' + esc(d.folder) + '</dd><dt>Diubah</dt><dd>' + date(d.diubah) + '</dd><dt>Izin Drive</dt><dd>' + (d.terbuka ? 'Terbuka bagi pemilik tautan' : 'Terbatas. Penerima tanpa izin tidak dapat membuka tautan Drive, jadi gunakan Kirim') + '</dd>' + (d.catatan ? '<dt>Catatan</dt><dd>' + esc(d.catatan) + '</dd>' : '') + '</dl>';
    if (admin()) b += '<details><summary>Ubah keterangan</summary><form id="docForm"><label class="field"><span>Judul</span><input name="judul" value="' + esc(d.judul) + '" required></label><div class="two"><label class="field"><span>Jenis</span><select name="jenis">' + opt(A.jenis, d.jenis) + '</select></label><label class="field"><span>Unit</span><select name="unit">' + opt(A.unit, d.unit) + '</select></label><label class="field"><span>Tahun</span><input name="tahun" value="' + esc(d.tahun) + '" placeholder="2026 atau 2025-2029"></label><label class="field"><span>Semester</span><select name="semester"><option value=""></option>' + opt(['Ganjil', 'Genap'], d.semester) + '</select></label></div>' +
      '<label class="field"><span>Kata kunci</span><input name="kunci" value="' + esc(d.kunci) + '"><small>Istilah lain yang biasa dipakai orang saat meminta dokumen ini</small></label><label class="field"><span>Catatan</span><textarea name="catatan">' + esc(d.catatan) + '</textarea></label><label class="field"><span>Akses</span><select name="akses"><option value="INTERNAL">Internal, hanya pengelola</option><option value="PUBLIK"' + (d.akses === 'PUBLIK' ? ' selected' : '') + '>Publik, terlihat oleh akun penelusur</option></select></label><div class="row"><button class="btn primary">Simpan</button><button type="button" class="btn danger" data-act="hide" data-id="' + esc(d.id) + '">Sembunyikan dari aplikasi</button></div></form></details>';
    dialog(d.judul, b, true);
    if (admin()) form('docForm', 'Menyimpan...', function (f) {
      var p = {}; ['judul', 'jenis', 'unit', 'tahun', 'semester', 'kunci', 'catatan', 'akses'].forEach(function (k) { p[k] = f[k].value.trim(); });
      return call('saveDoc', { id: d.id, patch: p }).then(function (r) { Object.assign(d, r.doc); A.version = r.version; reindex(); saveCache(); closeDialog(); render(); toast('Keterangan disimpan'); });
    });
  }

  function baseUrl() { return BOOT.gas || window.SIPADU_DEMO ? A.url : location.origin + location.pathname; }
  function linkOf(kode) { return baseUrl() + '?k=' + kode; }
  function dayOptions(v) { return [1, 7, 30, 90].map(function (n) { return '<option value="' + n + '"' + (n === Number(v) ? ' selected' : '') + '>' + n + ' hari</option>'; }).join(''); }
  function sendDialog(ids) {
    var from = A.view === 'permintaan' && A.need ? A.asks.filter(function (x) { return x.kode === A.ask; })[0] : null;
    var docs = ids.map(function (id) { return A.byId[id]; }).filter(Boolean), total = docs.reduce(function (n, d) { return n + (Number(d.ukuran) || 0); }, 0);
    var missing = A.view === 'permintaan' && A.need ? A.need.filter(function (n) { return !n.ids.some(function (id) { return ids.indexOf(id) >= 0; }); }).map(function (n) { return n.text; }) : [];
    dialog('Kirim ' + docs.length + ' dokumen', '<form id="sendForm"><label class="field"><span>Judul kiriman</span><input name="judul" maxlength="120" value="' + esc(docs.length === 1 ? docs[0].judul : 'Dokumen Akademik FKIP UHO') + '" required></label><div class="two"><label class="field"><span>Penerima (opsional)</span><input name="penerima" placeholder="Misalnya: LPPMP" value="' + esc(from ? from.nama : '') + '"></label><label class="field"><span>Tautan berlaku</span><select name="days">' + dayOptions(A.portal.hari) + '</select></label></div>' +
      '<div class="note">Penerima membuka satu tautan untuk melihat dan mengunduh dokumen ini, tanpa akun dan tanpa mengubah izin Drive. Siapa pun yang memegang tautan dapat mengunduhnya sampai masa berlaku habis.</div>' + (missing.length ? '<div class="note warn">Belum ada dokumen untuk: ' + esc(missing.join('; ')) + '. Hal ini ikut ditulis dalam pesan.</div>' : '') + '<div class="row"><button class="btn primary">Siapkan kiriman</button>' + (canShareFiles() ? '<button type="button" class="btn" id="fileShare">Bagikan berkasnya langsung</button>' : '') + '</div></form>');
    form('sendForm', 'Membuat tautan...', function (f) {
      var o = { ids: ids, judul: f.judul.value, penerima: f.penerima.value, days: Number(f.days.value) };
      if (from) { o.permintaan = from.kode; o.catatan = missing.length ? 'Belum tersedia: ' + missing.join('; ') : ''; }
      return call('shareCreate', o).then(function (r) { docs.forEach(function (d) { d.kirim = String((Number(d.kirim) || 0) + 1); }); A.shares = null;
        if (from) { A.asks = A.asks.filter(function (x) { return x !== from; }); A.ask = ''; A.need = null; A.needText = ''; A.sel = []; saveCache(); render(); }
        readyDialog(ids, docs, o, r, missing, total, from); });
    });
    if ($('fileShare')) $('fileShare').onclick = function () { shareFiles(docs, this); };
  }
  function readyDialog(ids, docs, o, r, missing, total, from) {
    var msg = 'Yth. ' + (o.penerima || 'Bapak/Ibu') + ',\n\nBerikut dokumen yang diminta:\n' + docs.map(function (d, i) { return (i + 1) + '. ' + d.judul; }).join('\n') + '\n\nUnduh melalui tautan berikut (berlaku sampai ' + date(r.sampai) + '):\n' + linkOf(r.kode) + (missing.length ? '\n\nBelum tersedia dan akan disusulkan:\n' + missing.map(function (m) { return '- ' + m; }).join('\n') : '') + '\n\nTerima kasih.\n' + A.portal.ttd;
    dialog('Kiriman siap', '<label class="field"><span>Pesan</span><textarea id="msg" style="min-height:250px">' + esc(msg) + '</textarea></label><label class="field"><span>Nomor WhatsApp (opsional)</span><input id="waNo" inputmode="tel" placeholder="0812..."><small>Kosongkan untuk memilih kontak atau grup di WhatsApp</small></label><div class="row"><a class="btn wa" id="waBtn" target="_blank" rel="noopener">WhatsApp</a><button class="btn" id="msgCopy">Salin pesan</button><button class="btn" id="linkCopy">Salin tautan saja</button></div>' +
      '<details><summary>Kirim lewat email</summary><form id="mailForm"><label class="field"><span>Alamat email</span><input name="to" inputmode="email" required><small>Pisahkan dengan koma bila lebih dari satu</small></label><label class="field"><span>Subjek</span><input name="subject" value="' + esc(o.judul) + '" required></label><label class="check"><input type="checkbox" name="attach"' + (total > 18874368 ? ' disabled' : '') + '><span>Lampirkan berkasnya<br><small class="muted">' + (total > 18874368 ? 'Total melebihi 18 MB, jadi hanya tautan yang dikirim' : 'Total ' + (size(total) || 'kecil')) + '</small></span></label><button class="btn primary">Kirim email</button></form></details>');
    var wa = function () { var n = $('waNo').value.replace(/\D/g, '').replace(/^0/, '62'); $('waBtn').href = WEB + 'wa.me/' + n + '?text=' + encodeURIComponent($('msg').value); };
    if (from && /^[+\d][\d\s-]{8,}$/.test(from.kontak)) $('waNo').value = from.kontak;
    if (from && from.kontak.indexOf('@') > 0) $('mailForm').to.value = from.kontak;
    $('msg').oninput = wa; $('waNo').oninput = wa; wa();
    $('msgCopy').onclick = function () { copy($('msg').value, 'Pesan disalin'); };
    $('linkCopy').onclick = function () { copy(linkOf(r.kode), 'Tautan disalin'); };
    form('mailForm', 'Mengirim email...', function (f) { return call('email', { ids: ids, to: f.to.value, subject: f.subject.value, body: $('msg').value, attach: f.attach.checked }).then(function (x) { closeDialog(); toast(window.SIPADU_DEMO ? 'Demo: email tidak benar-benar dikirim' : 'Email terkirim ke ' + x.sent + ' alamat'); }); });
  }

  /* ---------- Salin, unduh, ZIP, bagikan berkas ---------- */
  function copy(text, done) {
    var old = function () { var t = document.createElement('textarea'); t.value = text; ($('dialog').open ? $('dialog') : document.body).appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } t.remove(); toast(ok ? done : 'Browser menolak menyalin. Blok teksnya lalu salin manual.', !ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(done); }, old); else old();
  }
  function fetchFile(d, kode, progress) {
    var parts = [], info, got = 0;
    var step = function (at) {
      return call(kode ? 'shareChunk' : 'chunk', { id: d.id, offset: at, kode: kode }).then(function (r) {
        info = info || r; var bin = atob(r.data), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
        parts.push(a); got += a.length; if (progress && r.size) progress(Math.round(got / r.size * 100));
        if (r.next) return step(r.next);
        if (info.size && got !== info.size) throw new Error('Unduhan tidak lengkap. Coba lagi.');
        return { name: info.name, blob: new Blob(parts, { type: info.mime }) };
      });
    };
    return step(0);
  }
  function saveBlob(blob, name) { if (window.SIPADU_DEMO) return; var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); }
  function download(d, btn, kode) {
    toast('Menyiapkan ' + d.judul);
    return busy(btn, '', fetchFile(d, kode, function (p) { if (p < 100) toast('Mengunduh ' + p + '%'); })).then(function (f) { saveBlob(f.blob, f.name); toast(window.SIPADU_DEMO ? 'Demo: di aplikasi asli, ' + f.name + ' tersimpan di perangkat' : 'Unduhan selesai: ' + f.name); }).catch(quiet);
  }
  function getAll(docs, kode) {
    var out = [];
    return docs.reduce(function (p, d, i) { return p.then(function () { toast('Mengambil ' + (i + 1) + ' dari ' + docs.length + ' berkas'); return fetchFile(d, kode).then(function (f) { out.push(f); }); }); }, Promise.resolve()).then(function () { return out; });
  }
  function downloadMany(docs, btn, kode, name) {
    if (docs.length === 1) return download(docs[0], btn, kode);
    return busy(btn, 'Menyiapkan...', getAll(docs, kode).then(zip).then(function (b) { saveBlob(b, (name || 'Dokumen Akademik FKIP').replace(/[\\/:*?"<>|]+/g, '-') + '.zip'); toast(window.SIPADU_DEMO ? 'Demo: di aplikasi asli, ' + docs.length + ' berkas tersimpan dalam satu ZIP' : docs.length + ' berkas diunduh dalam satu ZIP'); })).catch(quiet);
  }
  function canShareFiles() { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch (e) { return false; } }
  function shareFiles(docs, btn) {
    busy(btn, 'Mengambil berkas...', getAll(docs)).then(function (list) {
      var files = list.map(function (f) { return new File([f.blob], f.name, { type: f.blob.type }); });
      if (!navigator.canShare({ files: files })) { toast('Jenis berkas ini tidak dapat dibagikan langsung. Gunakan tautan.', true); return; }
      // Browser mewajibkan sentuhan baru setelah berkas selesai diambil.
      btn.textContent = 'Berkas siap, tekan untuk membagikan'; btn.classList.add('primary');
      btn.onclick = function () { navigator.share({ files: files }).catch(quiet); };
    }).catch(quiet);
  }
  var CRC; function crc(a) { if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } } var x = 0xFFFFFFFF; for (var i = 0; i < a.length; i++) x = CRC[(x ^ a[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var body = [], dir = [], at = 0, names = {}, now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5, day = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
    return files.reduce(function (p, f) {
      return p.then(function () { return f.blob.arrayBuffer(); }).then(function (buf) {
        var data = new Uint8Array(buf), name = f.name.replace(/[\\/]/g, '-'), n = 1; while (names[name]) { n++; name = f.name.replace(/[\\/]/g, '-').replace(/(\.[^.]*)?$/, ' (' + n + ')$1'); } names[name] = 1;
        var nb = new TextEncoder().encode(name), c = crc(data), h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(10, time, true); h.setUint16(12, day, true); h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
        e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x800, true); e.setUint16(12, time, true); e.setUint16(14, day, true); e.setUint32(16, c, true); e.setUint32(20, data.length, true); e.setUint32(24, data.length, true); e.setUint16(28, nb.length, true); e.setUint32(42, at, true);
        body.push(h.buffer, nb, data); dir.push(e.buffer, nb); at += 30 + nb.length + data.length;
      });
    }, Promise.resolve()).then(function () {
      var len = dir.reduce(function (n, x) { return n + x.byteLength; }, 0), z = new DataView(new ArrayBuffer(22));
      z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, len, true); z.setUint32(16, at, true);
      return new Blob(body.concat(dir, [z.buffer]), { type: 'application/zip' });
    });
  }

  /* ---------- Halaman penerima kiriman ---------- */
  function receive(kode) {
    $('app').innerHTML = '<p class="boot busy">Membuka kiriman...</p>';
    call('shareOpen', { kode: kode }).then(function (r) {
      $('app').innerHTML = '<div class="receive"><header><h1 class="title">' + esc(r.judul) + '</h1><p>' + (r.pesan ? esc(r.pesan) + '\n' : '') + 'Dari ' + esc(A.portal.ttd) + '. Berlaku sampai ' + date(r.sampai) + '.</p></header>' +
        (r.docs.length > 1 ? '<p style="margin-bottom:14px"><button class="btn primary" id="all">' + ic('unduh') + 'Unduh semua (ZIP)</button></p>' : '') + '<div class="list">' + r.docs.map(function (d, i) { var k = kind(d); return '<div class="doc"><span class="kind ' + k[0] + '">' + esc(k[1]) + '</span><div class="open"><b>' + esc(d.judul) + '</b><span>' + metaLine(d) + '</span></div><button class="btn small" data-i="' + i + '">Unduh</button></div>'; }).join('') + '</div></div>';
      $('app').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.id === 'all') downloadMany(r.docs, b, kode, r.judul); else download(r.docs[Number(b.dataset.i)], b, kode); };
    }).catch(function (e) { $('app').innerHTML = '<div class="login"><div class="panel">' + logo() + '<h1>Kiriman tidak dapat dibuka</h1><p class="sub" style="margin-bottom:0">' + esc(e.message) + '</p></div></div>'; });
  }

  /* ---------- Tindakan ---------- */
  var ACT = {
    front: function (b) { ({ masuk: loginView, minta: askView, cek: checkView })[b.dataset.v](); },
    tab: function (b) { A.tab = b.dataset.v; manageView(); },
    asktake: function (b, id) { var x = A.asks.filter(function (a) { return a.kode === id; })[0]; A.ask = id; A.needText = x.isi; matchNeeds(); window.scrollTo(0, 0); },
    askclose: function (b, id) { ask(b, function () { return call('askClose', { kode: id }).then(function () { A.asks = A.asks.filter(function (a) { return a.kode !== id; }); saveCache(); render(); toast('Permintaan ditutup'); }); }); },
    view: function (b) { A.view = b.dataset.v; render(); window.scrollTo(0, 0); },
    logout: function () { call('logout').catch(quiet); signOut(); loginView(); },
    chip: function (b) { var k = b.dataset.k; A.filter[k] = !A.filter[k]; A.inside = null; A.limit = 50; b.setAttribute('aria-pressed', A.filter[k]); results(); },
    area: function (b) { A.filter = { bidang: b.dataset.v }; A.limit = 50; searchView(); },
    reset: function () { A.q = ''; A.filter = {}; A.inside = null; A.limit = 50; searchView(); },
    more: function () { A.limit += 100; results(); },
    inside: function (b) { busy(b, 'Memeriksa isi dokumen...', call('inside', { query: A.q })).then(function (ids) { A.inside = ids; results(); }).catch(quiet); },
    sel: function (b, id) { pick(id, b.checked); b.closest('.doc').classList.toggle('sel', b.checked); },
    needsel: function (b, id) { pick(id, b.checked); needList(); },
    needfind: function (b) { A.q = A.need[Number(b.dataset.i)].text; A.filter = {}; A.inside = null; A.view = 'cari'; render(); },
    needclear: function () { A.need = null; A.ask = ''; A.needText = ''; A.sel = []; render(); },
    match: matchNeeds,
    open: function (b, id) { openDoc(A.byId[id]); },
    down: function (b, id) { download(A.byId[id], b); },
    copy: function (b, id) { var d = A.byId[id]; copy(d.url, d.terbuka ? 'Tautan disalin' : 'Tautan disalin. Berkas ini terbatas, penerima perlu izin Drive'); },
    copysel: function () { copy(A.sel.map(function (id, i) { return (i + 1) + '. ' + A.byId[id].judul + '\n' + A.byId[id].url; }).join('\n\n'), 'Daftar tautan disalin'); },
    pin: function (b, id) { var d = A.byId[id], on = !d.pin; d.pin = on ? '1' : ''; results(); call('pin', { id: id, on: on }).then(function (r) { A.version = r.version; saveCache(); }).catch(function (e) { d.pin = on ? '' : '1'; results(); toast(e.message, true); }); },
    send1: function (b, id) { sendDialog([id]); },
    send: function () { sendDialog(A.sel.slice()); },
    zip: function (b) { downloadMany(A.sel.map(function (id) { return A.byId[id]; }), b); },
    clear: function () { A.sel = []; render(); },
    close: closeDialog,
    pack: function () {
      dialog('Simpan paket', '<form id="packForm"><label class="field"><span>Nama paket</span><input name="nama" maxlength="100" placeholder="Misalnya: Berkas SPM LPPMP 2026" required></label><p class="muted" style="margin-bottom:14px">' + A.sel.length + ' dokumen akan disimpan dalam paket ini.</p><button class="btn primary">Simpan paket</button></form>');
      form('packForm', 'Menyimpan...', function (f) { return call('savePack', { nama: f.nama.value, dokumen: A.sel }).then(function (r) { A.packs.push({ id: r.id, nama: f.nama.value.trim(), dokumen: A.sel.slice() }); saveCache(); closeDialog(); render(); toast('Paket disimpan'); }); });
    },
    packuse: function (b, id) { A.sel = A.packs.filter(function (p) { return p.id === id; })[0].dokumen.filter(function (x) { return A.byId[x]; }); tray(); toast(A.sel.length + ' dokumen dipilih. Tekan Kirim atau Unduh ZIP'); },
    packdel: function (b, id) { ask(b, function () { return call('deletePack', { id: id }).then(function () { A.packs = A.packs.filter(function (p) { return p.id !== id; }); saveCache(); render(); }); }); },
    srcdel: function (b, id) { ask(b, function () { return call('removeSource', { id: id }).then(refresh); }); },
    sync: function (b) { busy(b, 'Memeriksa folder...', call('sync').then(syncDone)).catch(quiet); },
    shares: function (b) { busy(b, 'Memuat...', call('shareList')).then(function (r) { A.shares = r; shareListView(); }).catch(quiet); },
    sharecopy: function (b, id) { copy(linkOf(id), 'Tautan disalin'); },
    sharestop: function (b, id) { ask(b, function () { return call('shareRevoke', { kode: id }).then(function () { A.shares.forEach(function (s) { if (s.kode === id) s.aktif = false; }); shareListView(); toast('Tautan dicabut'); }); }); },
    hide: function (b, id) { ask(b, function () { return call('saveDoc', { id: id, patch: { status: 'SEMBUNYI' } }).then(function (r) { A.docs = A.docs.filter(function (d) { return d.id !== id; }); A.version = r.version; reindex(); saveCache(); closeDialog(); render(); toast('Disembunyikan. Berkas asli tetap ada di Drive'); }); }); },
    bulk: function () {
      var keep = '<option value="">Tidak diubah</option>', o = function (l) { return keep + l.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join(''); };
      dialog('Ubah ' + A.sel.length + ' dokumen', '<form id="bulkForm"><div class="two"><label class="field"><span>Jenis</span><select name="jenis">' + o(A.jenis) + '</select></label><label class="field"><span>Unit</span><select name="unit">' + o(A.unit) + '</select></label><label class="field"><span>Tahun</span><input name="tahun" placeholder="Tidak diubah"></label><label class="field"><span>Akses</span><select name="akses">' + keep + '<option value="INTERNAL">Internal</option><option value="PUBLIK">Publik</option></select></label></div><button class="btn primary">Terapkan</button></form>');
      form('bulkForm', 'Menyimpan...', function (f) { var p = {}; ['jenis', 'unit', 'tahun', 'akses'].forEach(function (k) { if (f[k].value.trim()) p[k] = f[k].value.trim(); }); if (!Object.keys(p).length) return Promise.reject(new Error('Pilih minimal satu perubahan.')); return call('setMany', { ids: A.sel, patch: p }).then(function (r) { A.sel = []; closeDialog(); toast(r.count + ' dokumen diperbarui'); return refresh(); }); });
    }
  };
  // Tindakan yang menghapus sesuatu memerlukan dua kali tekan, tanpa kotak konfirmasi browser.
  function ask(b, fn) { if (b.dataset.sure) { busy(b, 'Memproses...', fn()).catch(quiet); return; } var old = b.textContent; b.dataset.sure = 1; b.textContent = 'Tekan lagi untuk memastikan'; setTimeout(function () { if (b.isConnected && !b.disabled) { delete b.dataset.sure; b.textContent = old; } }, 4000); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.disabled || !ACT[b.dataset.act]) return;
    var holder = b.closest('[data-id]'); ACT[b.dataset.act](b, holder && holder.dataset.id);
  });
  document.addEventListener('change', function (e) { var k = e.target.dataset && e.target.dataset.filter; if (k) { A.filter[k] = e.target.value; A.inside = null; A.limit = 50; results(); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && A.token && !$('dialog').open) { e.preventDefault(); if (A.view !== 'cari') { A.view = 'cari'; render(); } $('q').focus(); $('q').select(); }
    if (e.key === 'Enter' && e.target.id === 'q' && A.last && A.last[0]) openDoc(A.last[0].doc);
  });

  /* ---------- Mulai ---------- */
  var kode = BOOT.share || (new URLSearchParams(location.search).get('k') || '');
  try { var saved = JSON.parse(localStorage.getItem('sipadu8.portal') || 'null'); if (saved) A.portal = saved; } catch (x) { /* abaikan */ }
  // Nama, logo, dan status formulir mengikuti pengaturan terbaru tanpa menahan halaman.
  var fresh = function (after) { call('portal').then(function (p) { var same = JSON.stringify(p) === JSON.stringify(A.portal); setPortal(p); if (after) after(same); }).catch(quiet); };
  if (kode) { fresh(); receive(kode); return; }
  if (location.hash === '#permintaan') A.view = 'permintaan';
  if (!BOOT.gas && !window.SIPADU_DEMO && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(quiet);
  A.token = load('token'); A.keep = load('keep') === '1';
  if (!A.token || BOOT.page === 'minta' || new URLSearchParams(location.search).get('p') === 'minta') {
    var wantAsk = BOOT.page === 'minta' || new URLSearchParams(location.search).get('p') === 'minta';
    if (wantAsk) A.token = '';
    var show = function () { if (wantAsk && A.portal.permintaan) askView(); else loginView(); };
    show();
    fresh(function (same) { var typed = Array.prototype.some.call(document.querySelectorAll('#app input:not([type=checkbox]),#app textarea'), function (i) { return i.value; }); if (!same && !typed && !A.token) show(); });
    return;
  }
  try { var c = JSON.parse(load('cache') || 'null'); if (c) { apply(c); render(); } } catch (x) { /* salinan rusak: muat ulang dari layanan */ }
  if (!A.docs.length) $('app').innerHTML = '<p class="boot busy">Menyiapkan daftar arsip...</p>';
  refresh();
})();
