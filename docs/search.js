/* SIPADU Akademik 8 - mesin pencarian di perangkat (tanpa server). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SipaduSearch = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Setiap baris berisi istilah yang dianggap sama. Tambahkan baris baru bila perlu.
  var SYNONYMS = [
    ['sk', 'surat keputusan'],
    ['st', 'surat tugas'],
    ['ba', 'berita acara'],
    ['pkm', 'pengabdian kepada masyarakat', 'pengabdian masyarakat', 'pengabdian'],
    ['pa', 'dosen pa', 'pembimbing akademik', 'pembimbingan akademik', 'penasehat akademik', 'penasihat akademik'],
    ['rps', 'rencana pembelajaran semester'],
    ['krs', 'kartu rencana studi'],
    ['khs', 'kartu hasil studi'],
    ['prodi', 'program studi'],
    ['mhs', 'mahasiswa'],
    ['lkps', 'laporan kinerja program studi'],
    ['led', 'laporan evaluasi diri'],
    ['spmi', 'spm', 'penjaminan mutu', 'sistem penjaminan mutu internal'],
    ['ami', 'audit mutu internal'],
    ['survei', 'survey'],
    ['roadmap', 'road map', 'peta jalan'],
    ['renstra', 'rencana strategis'],
    ['renop', 'rencana operasional'],
    ['mbkm', 'merdeka belajar', 'kampus merdeka'],
    ['monev', 'monitoring dan evaluasi', 'monitoring evaluasi'],
    ['cpl', 'capaian pembelajaran lulusan'],
    ['dtps', 'dosen tetap program studi'],
    ['plp', 'pengenalan lapangan persekolahan'],
    ['kaldik', 'kalender akademik', 'kalender pendidikan'],
    ['ppkn', 'pendidikan pancasila dan kewarganegaraan'],
    ['pgsd', 'pendidikan guru sekolah dasar'],
    ['pbi', 'pendidikan bahasa inggris'],
    ['penjas', 'pendidikan jasmani', 'penjaskesrek'],
    ['mou', 'nota kesepahaman'],
    ['pks', 'perjanjian kerja sama', 'moa'],
    ['rekap', 'rekapitulasi', 'rekapan'],
    ['kerjasama', 'kerja sama'],
    ['skripsi', 'tugas akhir'],
    ['peraturan', 'aturan']
  ];

  var STOP = {};
  ('yang dan atau di ke dari untuk dengan pada dalam tentang oleh ini itu data file berkas dokumen arsip mohon tolong minta ' +
   'kirim kirimkan dikirim dikirimkan bisa dapat ada punya nya pak bu bapak ibu yth ya yah dong juga serta saya kami butuh ' +
   'perlu diperlukan segera terkait mengenai sesuai beserta tahun ta semester the of').split(' ').forEach(function (w) { STOP[w] = 1; });

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  var PHRASES = [];
  // Baris tambahan dari menu Pengaturan ditulis "kaprodi = ketua program studi, koordinator prodi".
  function setSynonyms(lines) {
    PHRASES = [];
    (lines || []).map(function (s) { return String(s).split(/[=,]/); }).concat(SYNONYMS).forEach(function (group) {
      var g = group.map(norm).filter(Boolean);
      if (g.length > 1) g.forEach(function (p) { PHRASES.push({ p: p, g: g }); });
    });
    PHRASES.sort(function (a, b) { return b.p.length - a.p.length; });
  }
  setSynonyms([]);

  function yearsOf(value) {
    var m = String(value || '').match(/20\d{2}/g) || [];
    if (!m.length) return [];
    var a = Number(m[0]), b = Number(m[m.length - 1]), out = [];
    if (b < a || b - a > 12) return m.map(Number);
    for (var y = a; y <= b; y++) out.push(y);
    return out;
  }

  var FIELDS = [['judul', 10], ['jenis', 6], ['unit', 6], ['kunci', 6], ['nama', 4], ['folder', 3], ['catatan', 3]];

  function build(docs) {
    var vocab = {};
    var items = docs.map(function (d) {
      var fields = FIELDS.map(function (f) {
        var t = norm(d[f[0]]), words = t ? t.split(' ') : [];
        words.forEach(function (w) { if (w.length > 3 && !/^\d+$/.test(w)) vocab[w] = (vocab[w] || 0) + 1; });
        return { text: ' ' + t + ' ', words: words, compact: t.replace(/ /g, ''), weight: f[1] };
      });
      return { doc: d, fields: fields, years: yearsOf(d.tahun) };
    });
    return { items: items, vocab: Object.keys(vocab) };
  }

  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = null, prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], low = i;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
        if (cur[j] < low) low = cur[j];
      }
      if (low > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }

  function parse(query) {
    var q = ' ' + norm(query) + ' ', terms = [], years = [];
    // "2025 1" dan "2025 2" berasal dari penulisan semester 2025.1 / 2025.2
    PHRASES.forEach(function (x) {
      var needle = ' ' + x.p + ' ';
      while (q.indexOf(needle) >= 0) {
        q = q.replace(needle, ' \u0001 ');
        if (!terms.some(function (t) { return t.alts === x.g; })) terms.push({ key: x.p, alts: x.g });
      }
    });
    var rest = q.replace(/\u0001/g, ' ').split(/\s+/).filter(Boolean);
    rest.forEach(function (w, i) {
      if (/^20\d{2}$/.test(w)) { years.push(Number(w)); return; }
      if (STOP[w]) return;
      if (/^\d$/.test(w) && years.length) return;
      terms.push({ key: w, alts: [w], last: i === rest.length - 1 });
    });
    return { terms: terms, years: years };
  }

  function altScore(field, alt, last) {
    if (field.text.indexOf(' ' + alt + ' ') >= 0) return 1;
    if (alt.length >= 3 || last) { if (field.text.indexOf(' ' + alt) >= 0) return 0.8; }
    if (alt.length >= 5 && field.compact.indexOf(alt.replace(/ /g, '')) >= 0) return 0.6;
    if (alt.length >= 4 && field.text.indexOf(alt) >= 0) return 0.5;
    return 0;
  }

  function termScore(item, term) {
    var best = 0, i, j;
    for (i = 0; i < item.fields.length; i++) {
      for (j = 0; j < term.alts.length; j++) {
        var s = altScore(item.fields[i], term.alts[j], term.last) * item.fields[i].weight * (term.fuzzy ? 0.6 : 1);
        if (s > best) best = s;
      }
    }
    return best;
  }

  function matchFilter(d, item, f) {
    if (!f) return true;
    if (f.bidang && d._b !== f.bidang) return false;
    if (f.jenis && d.jenis !== f.jenis) return false;
    if (f.unit && d.unit !== f.unit) return false;
    if (f.tahun && item.years.indexOf(Number(f.tahun)) < 0) return false;
    if (f.pin && !d.pin) return false;
    if (f.akses && d.akses !== f.akses) return false;
    return true;
  }

  function search(index, query, filter) {
    var parsed = parse(query), terms = parsed.terms, corrected = [];
    var pool = index.items.filter(function (it) { return matchFilter(it.doc, it, filter); });
    if (!terms.length && !parsed.years.length) {
      return { results: pool.map(function (it) { return { doc: it.doc, score: 0 }; }), mode: 'semua', corrected: [] };
    }
    // Istilah yang tidak cocok dengan apa pun dikoreksi memakai kosakata arsip.
    terms = terms.map(function (t) {
      if (t.alts.length > 1 || t.key.length < 4) return t;
      if (index.items.some(function (it) { return termScore(it, t) > 0; })) return t;
      var max = t.key.length >= 8 ? 2 : 1, hits = [], best = max + 1;
      index.vocab.forEach(function (w) {
        var n = distance(t.key, w, max);
        if (n <= max) { if (n < best) { best = n; hits = [w]; } else if (n === best) hits.push(w); }
      });
      if (!hits.length) return t;
      corrected.push({ from: t.key, to: hits[0] });
      return { key: t.key, alts: hits, fuzzy: true };
    });
    var total = terms.length + parsed.years.length, scored = [];
    pool.forEach(function (it) {
      var hit = 0, score = 0;
      terms.forEach(function (t) { var s = termScore(it, t); if (s > 0) { hit++; score += s; } });
      var text = it.fields[0].text + it.fields[4].text;
      parsed.years.forEach(function (y) {
        if (text.indexOf(' ' + y + ' ') >= 0) { hit++; score += 9; }
        else if (it.years.indexOf(y) >= 0) { hit++; score += 5; }
      });
      if (!hit) return;
      score += Math.min(3, Number(it.doc.kirim) || 0) + (it.doc.pin ? 2 : 0);
      scored.push({ doc: it.doc, score: score, hit: hit });
    });
    var exact = scored.filter(function (x) { return x.hit === total; }), mode = 'tepat';
    if (!exact.length) {
      mode = 'terdekat';
      var top = scored.reduce(function (m, x) { return Math.max(m, x.hit); }, 0);
      exact = scored.filter(function (x) { return x.hit === top && x.hit >= total / 2; });
    }
    exact.sort(function (a, b) { return b.score - a.score || String(b.doc.diubah).localeCompare(String(a.doc.diubah)); });
    return { results: exact, mode: exact.length ? mode : 'kosong', corrected: corrected };
  }

  // Memecah pesan permintaan ("mohon kirim a, b, dan c") menjadi butir-butir data.
  function splitRequest(text) {
    var raw = String(text || '').replace(/\r/g, '');
    var lines = raw.split(/\n|;/).map(function (s) { return s.trim(); }).filter(Boolean);
    var marked = lines.filter(function (s) { return /^(\(?\d{1,2}[.)]|\(?[a-zA-Z][.)]|[-*\u2022\u2013])\s*\S/.test(s); });
    if (marked.length >= 1 && lines.length > 1) lines = marked;
    var out = [];
    lines.forEach(function (line) {
      var isMarked = marked.indexOf(line) >= 0;
      var s = line.replace(/^(\(?\d{1,2}[.)]|\(?[a-zA-Z][.)]|[-*\u2022\u2013])\s*/, '');
      if (!isMarked) s = s.replace(/^.*?\b(kirimkan|kirim|butuh|perlu|minta|membutuhkan|memerlukan|siapkan)\b\s*(data|berkas|dokumen|file)?\s*:?\s*/i, '');
      var parts = isMarked ? [s] : s.split(/,\s*(?:dan\s+|serta\s+)?|\s+(?:serta)\s+/i);
      parts.forEach(function (p) {
        p = p.replace(/^\s*(dan|serta)\s+/i, '').replace(/[.?!:]+$/, '').trim();
        var t = parse(p);
        if (t.terms.length) out.push(p);
      });
    });
    return out.slice(0, 40);
  }

  return { norm: norm, build: build, search: search, parse: parse, splitRequest: splitRequest, yearsOf: yearsOf, setSynonyms: setSynonyms };
});
