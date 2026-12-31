# SIPADU Akademik FKIP UHO 8.1

Aplikasi arsip dokumen bagian akademik: cari, unduh, salin, dan kirim dokumen Google Drive.

| Folder | Isi |
|---|---|
| `gas/` | Tiga berkas untuk Google Apps Script: `Code.gs`, `Index.html`, `appsscript.json` |
| `docs/` | Tampilan untuk GitHub Pages, dapat dipasang di layar utama HP |
| `scripts/build.js` | Menyusun ulang `gas/Index.html` dari `docs/` |
| `tests/run.js` | Uji otomatis dengan tiruan layanan Google |

## Bagian A. Google Apps Script (wajib)

1. Buka https://script.google.com, tekan **Project baru**, lalu beri nama `SIPADU Akademik`. SIPADU 7 tidak perlu disentuh.
2. Tekan ikon gerigi **Setelan project** di kiri, lalu centang **Tampilkan file manifes "appsscript.json" di editor**.
3. Kembali ke **Editor**. Hapus seluruh isi setiap berkas sebelum menempel:
   - `Code.gs`: tempel isi `gas/Code.gs`.
   - `appsscript.json`: tempel isi `gas/appsscript.json`.
   - Tekan **+ > HTML**, beri nama `Index` (tanpa `.html`), lalu tempel isi `gas/Index.html`.
4. Tekan **Simpan** (Ctrl+S). Pilih fungsi `setupSipadu` di bilah atas, lalu tekan **Jalankan**.
5. Setujui izin. Bila muncul "Google belum memverifikasi aplikasi ini", pilih **Lanjutan > Buka SIPADU Akademik**, lalu **Izinkan**. Peringatan ini wajar karena aplikasi dibuat dan dijalankan oleh akun Anda sendiri.
6. Catat username dan password awal dari **Log eksekusi**. Folder **ARSIP AKADEMIK FKIP UHO** dan basis datanya kini sudah ada di Google Drive.
7. Tekan **Deploy > Deployment baru**, pilih jenis **Aplikasi web**. Jalankan sebagai: **Saya**. Yang memiliki akses: **Siapa saja**. Tekan **Deploy**.
8. Salin **URL aplikasi web** yang berakhiran `/exec`, buka, lalu masuk dengan akun pengelola.
9. Ganti kedua password di **Kelola > Akun**. Sesuaikan nama, moto, dan logo di **Kelola > Pengaturan**.
10. Masukkan dokumen ke folder arsip di Drive, lalu buka **Kelola > Folder dan berkas** dan tekan **Periksa semua folder sekarang**. Folder lama tidak perlu dipindahkan, cukup daftarkan tautannya di tempat yang sama.

Pilihan **Siapa saja** diperlukan agar penerima kiriman dapat membuka tautan tanpa akun Google. Daftar arsip tetap memerlukan login.

## Bagian B. GitHub Pages (disarankan)

1. Ekstrak ZIP di komputer. Buka `docs/config.js` dengan Notepad, lalu isi alamat dari langkah A.8 di antara tanda kutip:

   ```js
   apiUrl: 'https://script.google.com/macros/s/.../exec'
   ```

2. Masuk ke https://github.com, tekan **+ > New repository**. Nama: `sipadu-akademik`. Pilih **Public**, lalu tekan **Create repository**.
3. Pada halaman repositori, tekan tautan **uploading an existing file**.
4. Buka folder hasil ekstrak, pilih semua isinya (`docs`, `gas`, `scripts`, `tests`, `README.md`), lalu seret ke halaman GitHub. Seret isinya, bukan folder pembungkusnya. Tunggu semua berkas termuat, lalu tekan **Commit changes**.
5. Buka **Settings > Pages**. Source: **Deploy from a branch**. Branch: `main`, folder: `/docs`. Tekan **Save**.
6. Tunggu beberapa menit, lalu muat ulang halaman itu. Alamatnya berbentuk `https://NAMA-AKUN.github.io/sipadu-akademik/`.
7. Buka alamat tersebut di HP, lalu pilih **Tambahkan ke layar utama** dari menu browser.

Pada akun GitHub gratis, Pages memerlukan repositori publik. Repositori ini tidak memuat dokumen, password, maupun daftar arsip. Jangan pernah menaruh password atau data arsip di dalamnya.

## Alur permintaan data

1. Peminta membuka halaman depan, memilih **Minta data**, menulis kebutuhannya, lalu menerima kode.
2. Permintaan masuk ke antrean di menu **Permintaan**. Tekan **Carikan dokumen**, periksa hasilnya, lalu kirim.
3. Peminta melihat status dan mengambil berkas melalui **Cek permintaan** dengan kode tadi.

Permintaan yang datang melalui WhatsApp cukup ditempel di menu **Permintaan**. Formulir umum dapat dimatikan di **Kelola > Pengaturan**.

## Struktur folder arsip

| Folder utama | Subfolder |
|---|---|
| 01 Akademik | SK, Surat Tugas, Kalender Akademik, Kurikulum, RPS, Jadwal, Pedoman, Peraturan, Rekap Data, Laporan |
| 02 Akreditasi | Dokumen Akreditasi, Sertifikat |
| 03 Data Fakultas | Rencana dan Road Map, Kerja Sama, Struktur Organisasi, Dosen dan Tenaga Kependidikan |
| 04 Survei dan Mutu | Survei, Penjaminan Mutu |
| 05 Persuratan | Surat, Berita Acara, Notulen, Formulir |
| 99 Belum Dikelompokkan | Berkas yang jenisnya belum dikenali |

Pertahankan nama folder ini. Anda boleh menambah subfolder. Folder yang terhapus dapat dibuat kembali dengan menjalankan `buatFolderArsip` dari editor. Contoh nama berkas yang mudah dikenali: `SK Pembimbing Akademik PPKn 2026.pdf`.

## Memindahkan arsip SIPADU 7

Buka **Kelola > Pindahkan arsip SIPADU 7**, lalu tempel tautan spreadsheet basis data lama. Berkas dan data lama tidak diubah.

## Memperbarui aplikasi

- Mengubah tampilan: sunting `docs/`, jalankan `node scripts/build.js`, lalu tempel ulang `gas/Index.html`.
- Setelah mengubah kode di Apps Script: **Deploy > Kelola deployment > Edit > Versi baru**. Alamat `/exec` tidak berubah.
- Nama, logo, moto, jenis dokumen, unit, dan istilah yang sama diubah di **Kelola > Pengaturan**, tanpa menyentuh kode.
- Memperbarui GitHub: buka berkasnya, tekan ikon pensil, tempel isi baru, lalu **Commit changes**.
- Menguji: `node tests/run.js`.

## Bila ada kendala

| Gejala | Tindakan |
|---|---|
| Lupa password pengelola | Jalankan `resetPengelola` dari editor, lalu lihat Log eksekusi |
| `Drive is not defined` | Isi `appsscript.json` belum diganti (langkah A.3) |
| Pages menampilkan "Layanan tidak dapat dihubungi" | Periksa `config.js` dan pastikan akses deployment **Siapa saja** |
| Dokumen baru belum muncul | **Kelola > Periksa semua folder sekarang**. Pemeriksaan otomatis berjalan sekitar pukul 05.00 WITA |

## Batasan

- Unggah melalui aplikasi maksimum 200 MB per berkas. Berkas lebih besar diunggah langsung ke folder Drive.
- Google Docs dan Slides diunduh sebagai PDF, Google Sheets sebagai XLSX, maksimum 10 MB hasil ekspor.
- Lampiran email maksimum 18 MB. Jumlah penerima per hari mengikuti kuota akun Google.
