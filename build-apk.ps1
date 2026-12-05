# Build APK FitApp di cloud Expo (gratis), lalu install di HP. Tidak perlu Android Studio.
#   cd $HOME\Documents\FitApp
#   powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
#
# Butuh akun Expo gratis (https://expo.dev/signup). Build memakan waktu sekitar 10-25 menit.

$ErrorActionPreference = 'Continue'  # stderr dari npx/wrangler tidak boleh menghentikan script; exit code dicek manual
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$docs = Split-Path -Parent $root
$app  = Join-Path $docs 'FitAppApp'

if (-not (Test-Path $app)) { Write-Host 'FitAppApp belum ada. Jalankan setup.ps1 dulu.' -ForegroundColor Red; exit 1 }

# pastikan kode terbaru ikut
Copy-Item (Join-Path $root 'App.js') $app -Force
Copy-Item (Join-Path $root 'src') $app -Recurse -Force
Copy-Item (Join-Path $root 'eas.json') $app -Force

Set-Location $app

Write-Host '[1/3] Login Expo...' -ForegroundColor Cyan
& npx.cmd --yes eas-cli@latest whoami 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  & npx.cmd --yes eas-cli@latest login
  if ($LASTEXITCODE -ne 0) { Write-Host 'Login gagal.' -ForegroundColor Red; exit 1 }
}

Write-Host '[2/3] Menyiapkan project di Expo (jawab Y kalau ditanya membuat project)...' -ForegroundColor Cyan
& npx.cmd --yes eas-cli@latest init
if ($LASTEXITCODE -ne 0) { Write-Host 'eas init gagal.' -ForegroundColor Red; exit 1 }

Write-Host '[3/3] Build APK di cloud. Tunggu, jangan tutup jendela ini...' -ForegroundColor Cyan
& npx.cmd --yes eas-cli@latest build --platform android --profile preview
if ($LASTEXITCODE -ne 0) { Write-Host 'Build gagal. Kirim pesan errornya ke Claude.' -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host 'SELESAI. Di akhir output ada link/QR download APK.' -ForegroundColor Green
Write-Host 'Buka link itu DI HP, download, lalu install (izinkan "install dari sumber ini" kalau diminta).'
