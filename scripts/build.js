/* Menggabungkan docs/ menjadi gas/Index.html. Jalankan: node scripts/build.js [--demo berkas.html] */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const css = read('docs/styles.css'), search = read('docs/search.js'), app = read('docs/app.js');
const body = read('docs/index.html').match(/<div id="app">[\s\S]*?<\/noscript>/)[0];
for (const [n, s] of [['search.js', search], ['app.js', app]]) {
  // HtmlService mengolah <? sebagai kode server, dan </script> menutup skrip lebih awal.
  if (/<\?|<\/script/i.test(s)) throw new Error(n + ' memuat urutan yang merusak templat Apps Script.');
}
const page = (scripts, note = '', head = '') => `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>SIPADU Akademik FKIP UHO</title>${head}
<style>
${css}</style>
</head>
<body>
${note}${body}
${scripts.map(s => '<script>\n' + s + '\n</script>').join('\n')}
</body>
</html>
`;
fs.writeFileSync(path.join(root, 'gas/Index.html'), page(['window.SIPADU_BOOT = <?!= boot ?>;', search, app]));
const at = process.argv.indexOf('--demo');
if (at > 0) {
  const start = `(function(){
var g=createGasMock(DEMO_FILES);Object.keys(g).forEach(function(k){if(k[0]!=='_')window[k]=g[k];});
var api=new Function(${JSON.stringify(read('gas/Code.gs') + '\nsetupSipadu();setAccount_("admin","demo","demo");addSource_({url:"https://drive.google.com/drive/folders/DEMOFOLDER0000000000000001"},{user:"demo"});api({fn:"askSend",args:{nama:"Rahmawati",asal:"LPPMP",kontak:"",isi:"1. SK pembimbing akademik 2026\\n2. Survei kepuasan 2025.2\\n3. Sertifikat akreditasi unggul"}});return {api:api,mail:MailApp};').replace(/<\/script/gi, '<\\/script')})();
var last='';window.SIPADU_DEMO=function(req){return new Promise(function(ok){setTimeout(function(){ok(JSON.parse(JSON.stringify(api.api(JSON.parse(JSON.stringify(req))))));},120);});};
var r=api.api({fn:'login',args:{username:'demo',password:'demo'}});try{sessionStorage.setItem('sipadu8.token',r.data.token);}catch(e){}
})();`;
  fs.writeFileSync(process.argv[at + 1], page([read('tests/gas-mock.js'), read('scripts/demo-data.js'), start, search, app],
    '<p class="demo">Demo dengan data contoh. Tidak tersambung ke Google Drive, dan tautan kirimannya tidak aktif. Isian kembali ke awal saat halaman dimuat ulang.</p>\n',
    '\n<meta name="claude:search" content="Demo aplikasi arsip dokumen akademik fakultas. Pengguna mencari dokumen, menempel pesan permintaan data, memilih berkas, lalu menyiapkan tautan kiriman. Tampilan biru tua dengan daftar dokumen dan kotak pencarian besar.">').replace(',viewport-fit=cover', ''));
}
console.log('Selesai: gas/Index.html');
