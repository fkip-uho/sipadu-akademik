/* Tiruan layanan Google untuk pengujian dan demo. Tidak menyentuh akun Google mana pun. */
(function (root) {
  'use strict';
  function create(drive) {
    var props = {}, cache = {}, books = {}, files = drive, seq = 0, mails = [], logs = [], sessions = {};
    var b64 = { enc: function (a) { var s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i] & 255); return btoa(s); }, dec: function (t) { var s = atob(t), a = []; for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i)); return a; } };
    function hash(s) { var out = [], h = 2166136261; for (var r = 0; r < 32; r++) { for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i) ^ r, 16777619); out.push((h >>> 24) - 128); h = Math.imul(h ^ r, 16777619); } return out; }
    function pad(n, w) { return String(n).padStart(w || 2, '0'); }
    function Sheet(name) { this.name = name; this.data = []; }
    Sheet.prototype = {
      setName: function (n) { this.book.sheets = this.book.sheets.filter(function (x) { return x !== this; }, this); this.name = n; this.book.sheets.unshift(this); return this; },
      getMaxRows: function () { return 1000; }, getLastColumn: function () { return (this.data[0] || []).length; }, insertRowsAfter: function () {}, setFrozenRows: function () {},
      getLastRow: function () { for (var i = this.data.length; i > 0; i--) if ((this.data[i - 1] || []).some(function (c) { return c !== '' && c != null; })) return i; return 0; },
      getDataRange: function () { return this.getRange(1, 1, this.getLastRow(), (this.data[0] || []).length); },
      getRange: function (r, c, h, w) {
        var d = this.data, self = { setNumberFormat: function () { return self; }, setFontWeight: function () { return self; }, setBackground: function () { return self; }, setFontColor: function () { return self; },
          getValues: function () { var o = []; for (var i = 0; i < h; i++) { o.push([]); for (var j = 0; j < w; j++) o[i].push((d[r - 1 + i] || [])[c - 1 + j] == null ? '' : d[r - 1 + i][c - 1 + j]); } return o; },
          setValues: function (v) { if (v.length !== h || v.some(function (x) { return x.length !== w; })) throw new Error('Ukuran range tidak cocok'); v.forEach(function (row, i) { d[r - 1 + i] = d[r - 1 + i] || []; row.forEach(function (x, j) { if (/^=/.test(String(x))) throw new Error('Rumus lolos ke Sheets: ' + x); d[r - 1 + i][c - 1 + j] = String(x); }); }); return self; },
          clearContent: function () { for (var i = 0; i < h; i++) d[r - 1 + i] = []; } };
        return self;
      }
    };
    function Book(n) { this.id = 'book' + (++seq) + 'xxxxxxxxxxxxxxxx'; this.sheets = []; books[this.id] = this; this.insertSheet('Sheet1'); }
    Book.prototype = { getId: function () { return this.id; }, getSheets: function () { return this.sheets; }, getSheetByName: function (n) { return this.sheets.filter(function (s) { return s.name === n; })[0] || null; }, insertSheet: function (n) { var s = new Sheet(n); s.book = this; this.sheets.push(s); return s; } };
    function addFile(f) { f.id = f.id || 'mock' + pad(++seq, 20); files.push(f); return f; }
    function byId(id) { var f = files.filter(function (x) { return x.id === id && !x.trashed; })[0]; if (!f) throw new Error('File not found: ' + id); return f; }
    function folderApi(f) { return { getId: function () { return f.id; }, getName: function () { return f.name; }, getUrl: function () { return f.webViewLink; },
      getFoldersByName: function (n) { var l = files.filter(function (x) { return x.name === n && (x.parents || [])[0] === f.id; }); return { hasNext: function () { return !!l.length; }, next: function () { return folderApi(l.shift()); } }; },
      createFolder: function (n) { return mk(n, [f.id]); } }; }
    function mk(n, parents) { var id = 'fold' + pad(++seq, 20); return folderApi(addFile({ id: id, name: n, mimeType: FOLDER_, parents: parents || ['root'], webViewLink: 'https://drive.google.com/drive/folders/' + id })); }
    var FOLDER_ = 'application/vnd.google-apps.folder';
    function resp(code, bytes, headers) { return { getResponseCode: function () { return code; }, getContent: function () { return bytes; }, getContentText: function () { return bytes.map(function (c) { return String.fromCharCode(c); }).join(''); }, getHeaders: function () { return headers || {}; }, getBlob: function () { var b = { bytes: bytes, setName: function (n) { b.name = n; return b; } }; return b; } }; }
    var g = {
      PropertiesService: { getScriptProperties: function () { return { getProperty: function (k) { return k in props ? props[k] : null; }, setProperty: function (k, v) { props[k] = String(v); }, setProperties: function (o) { Object.keys(o).forEach(function (k) { props[k] = String(o[k]); }); }, deleteProperty: function (k) { delete props[k]; }, getProperties: function () { return Object.assign({}, props); } }; } },
      CacheService: { getScriptCache: function () { return { get: function (k) { return k in cache ? cache[k] : null; }, put: function (k, v) { cache[k] = v; }, remove: function (k) { delete cache[k]; } }; } },
      LockService: { getScriptLock: function () { return { tryLock: function () { if (g._lock) throw new Error('Kunci bersarang'); g._lock = true; return true; }, releaseLock: function () { g._lock = false; } }; } },
      Utilities: { newBlob: function (t) { return { getBytes: function () { return new TextEncoder().encode(t); } }; }, DigestAlgorithm: {}, Charset: {}, getUuid: function () { var h = ''; for (var i = 0; i < 32; i++) h += Math.floor(Math.random() * 16).toString(16); return h.replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, '$1-$2-4$3-a$4-$5'); }, computeDigest: function (a, s) { return hash(s); },
        base64Encode: b64.enc, base64Decode: b64.dec, formatDate: function (d, tz, f) { var x = new Date(d.getTime() + 8 * 3600000); return f.replace('yyyy', x.getUTCFullYear()).replace('MM', pad(x.getUTCMonth() + 1)).replace('dd', pad(x.getUTCDate())).replace('HH', pad(x.getUTCHours())).replace('mm', pad(x.getUTCMinutes())).replace('ss', pad(x.getUTCSeconds())); } },
      SpreadsheetApp: { create: function (n) { return new Book(n); }, openById: function (id) { if (!books[id]) throw new Error('Tidak ada'); return books[id]; }, flush: function () {} },
      DriveApp: { createFolder: function (n) { return mk(n); }, getFolderById: function (id) { return folderApi(byId(id)); } },
      Drive: { Files: { get: function (id) { return Object.assign({}, byId(id)); }, list: function (o) {
        g._lists = (g._lists || 0) + 1; var parents = (o.q.match(/'([^']+)' in parents/g) || []).map(function (s) { return s.split("'")[1]; }), text = (o.q.match(/fullText contains '(.*?)' and/) || [])[1];
        var l = files.filter(function (f) { return !f.trashed && (parents.length ? (f.parents || []).some(function (p) { return parents.indexOf(p) >= 0; }) : f.mimeType !== FOLDER_ && String(f.text || '').toLowerCase().indexOf(text.toLowerCase()) >= 0); });
        var at = Number(o.pageToken || 0), n = Math.min(o.pageSize, g._page || 1000); return { files: l.slice(at, at + n).map(function (f) { return Object.assign({}, f); }), nextPageToken: at + n < l.length ? String(at + n) : undefined }; } } },
      ScriptApp: { getOAuthToken: function () { return 'T'; }, getService: function () { return { getUrl: function () { return 'https://script.google.com/macros/s/DEMO/exec'; } }; }, getProjectTriggers: function () { return []; }, deleteTrigger: function () {}, newTrigger: function () { var t = { timeBased: function () { return t; }, everyDays: function () { return t; }, atHour: function () { return t; }, create: function () {} }; return t; } },
      MailApp: { getRemainingDailyQuota: function () { return 100; }, sendEmail: function (m) { mails.push(m); } },
      Logger: { log: function () { var a = [].slice.call(arguments), s = String(a.shift()); logs.push(s.replace(/%s/g, function () { return a.shift(); })); } },
      ContentService: { MimeType: {}, createTextOutput: function (t) { return { setMimeType: function () { return { text: t }; } }; } }, HtmlService: {},
      UrlFetchApp: { fetch: function (url, o) {
        o = o || {}; var h = o.headers || {};
        if (/uploadType=resumable/.test(url)) { var id = 'sess' + (++seq); sessions[id] = { meta: JSON.parse(o.payload), mime: h['X-Upload-Content-Type'], bytes: [] }; return resp(200, [], { Location: 'https://upload/' + id }); }
        if (/^https:\/\/upload\//.test(url)) { var s = sessions[url.split('/').pop()], m = h['Content-Range'].match(/bytes (\d+)-(\d+)\/(\d+)/).map(Number); if (m[1] !== s.bytes.length || m[2] - m[1] + 1 !== o.payload.length) throw new Error('Rentang unggah salah');
          for (var i = 0; i < o.payload.length; i++) s.bytes.push(o.payload[i]); if (s.bytes.length < m[3]) { if (o.payload.length % 262144) throw new Error('Bagian bukan kelipatan 256 KB'); return resp(308, []); }
          var f = addFile({ name: s.meta.name, parents: s.meta.parents, mimeType: s.mime, size: String(s.bytes.length), bytes: s.bytes, modifiedTime: new Date().toISOString(), webViewLink: 'https://drive.google.com/file/d/new/view' }); return resp(200, JSON.stringify({ id: f.id }).split('').map(function (c) { return c.charCodeAt(0); })); }
        var file = byId(url.match(/files\/([^/?]+)/)[1]), bytes = file.bytes || (file.bytes = Array.from(new Uint8Array(Number(file.size) || 900)).map(function (x, i) { return i * 7 & 255; }));
        if (/\/export/.test(url)) return resp(200, bytes);
        var r = (h.Range || '').match(/(\d+)-(\d+)/); return r ? resp(206, bytes.slice(Number(r[1]), Number(r[2]) + 1)) : resp(200, bytes);
      } }
    };
    g._ = { props: props, books: books, files: files, mails: mails, logs: logs, addFile: addFile, Book: Book };
    return g;
  }
  if (typeof module === 'object' && module.exports) module.exports = create; else root.createGasMock = create;
})(typeof self !== 'undefined' ? self : this);
