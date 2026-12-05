# FitApp (project pribadi)

Jadwal & log gym, kalori dari foto, AI coach yang mengatur jadwal, tracking GPS ala Strava,
berat badan + estimasi body fat, langkah dari Garmin.

## Isi folder

- `App.js`, `src/`   : aplikasi mobile (Expo / React Native)
- `server/`          : logika server AI + server lokal (opsional, buat tes)
- `worker/`, `wrangler.toml` : server AI versi cloud (Cloudflare Workers, gratis, selalu nyala)
- `setup.ps1`, `deploy-cloud.ps1`, `build-apk.ps1` : script otomatis
- `server/app-token.txt` : token rahasia penghubung app dan server (dibuat otomatis, jangan dibagikan)

Semua perintah dijalankan di PowerShell dari folder ini:
`cd $HOME\Documents\FitApp`

## A. Tes cepat (laptop harus nyala)

```
powershell -ExecutionPolicy Bypass -File .\setup.ps1
```
Lalu double-click `start-app.bat`, scan QR pakai Expo Go. Tab Jadwal, Log, Tubuh, Aktivitas jalan tanpa server.
Fitur AI (Makan, Coach) butuh server: pakai B di bawah.

## B. Jalan terus tanpa laptop (disarankan)

Syarat: akun Cloudflare gratis (https://dash.cloudflare.com/sign-up), akun Expo gratis (https://expo.dev/signup),
dan API key Gemini (https://aistudio.google.com/apikey). Kalau memakai paket berbayar, atur anggaran/notifikasi biaya di Google Cloud.

1. Server AI ke cloud (sekali saja):
   ```
   powershell -ExecutionPolicy Bypass -File .\deploy-cloud.ps1
   ```
   Token dibuat dan dipasang otomatis. Kamu hanya menempel API key (tersembunyi). Alamat server otomatis masuk ke app.
2. Build APK (sekitar 10-25 menit, jalan di cloud Expo):
   ```
   powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
   ```
   Di akhir ada link download. Buka di HP, download, install APK (izinkan "install dari sumber ini").
3. Selesai. App berdiri sendiri di HP: tanpa Expo Go, tanpa laptop. Data tersimpan di HP.

Kalau kode diubah, jalankan `build-apk.ps1` lagi lalu install APK baru (data tidak hilang selama
kamu meng-install di atas versi lama, bukan uninstall).

## C. Sambungkan Garmin (opsional)

Alur: jam Garmin -> app Garmin Connect -> Health Connect -> FitApp. Garmin Connect mengirim langkah, jarak,
detak jantung, tidur, BB, dan aktivitas ke Health Connect (satu arah, setelah jam sync ke HP).

1. Di HP: aktifkan Health Connect di Garmin Connect (Pengaturan > Health Connect; nama menu bisa beda per versi).
2. Di laptop, pasang library Garmin lalu build ulang:
   ```
   powershell -ExecutionPolicy Bypass -File .\setup.ps1 -WithGarmin
   powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
   ```
3. Di app: Lainnya > Garmin > Sinkron dari Garmin.

Kalau build gagal setelah menambah Garmin, jalankan setup.ps1 tanpa `-WithGarmin` lalu build lagi,
dan kirim pesan errornya ke Claude. Tanpa langkah ini, semua tab lain tetap jalan; langkah bisa diketik manual.

## Fitur

| Tab | Fungsi |
|---|---|
| Jadwal | Jadwal harian, template, edit, cara melakukan gerakan, catat set, timer istirahat, hari istirahat jalan 10k langkah |
| Makan | Foto makanan -> estimasi kalori & makro, total harian vs target |
| Coach | Chat dengan AI yang membaca datamu, mengusulkan perubahan jadwal minggu ini (tukar sesi, kurangi set, ganti gerakan), dan membuat jadwal otomatis |
| Aktivitas | Rekam lari/sepeda/jalan dengan GPS (jarak, waktu, pace) |
| Lainnya | Ringkasan mingguan, tubuh (BB + body fat), log manual, Garmin, profil & koneksi server |

## Catatan

- Kalori dari foto hanya estimasi (bisa meleset 20-30%). Koreksi manual kalau tahu angka sebenarnya.
- Coach bukan dokter. Kalau nyeri tajam atau cedera, konsultasi tenaga medis.
- Tracking GPS jalan selama app terbuka dan layar menyala.
- AI memakai Google Gemini lewat API key milikmu. Foto sudah diperkecil otomatis untuk menghemat biaya.
- Paket gratis Gemini punya batas pemakaian, dan Google dapat memakai data paket gratis untuk meningkatkan produknya. Kalau tidak mau foto makanan dan data kebugaranmu dipakai begitu, pakai paket berbayar.
- Jangan commit `server/.env` dan `server/app-token.txt` ke Git.
