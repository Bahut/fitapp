# Setup / update FitApp. Aman dijalankan berulang.
#   cd $HOME\Documents\FitApp
#   powershell -ExecutionPolicy Bypass -File .\setup.ps1
# Tambahkan -WithGarmin kalau mau sinkron Garmin (Health Connect) di APK:
#   powershell -ExecutionPolicy Bypass -File .\setup.ps1 -WithGarmin
param([switch]$WithGarmin)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path   # ...\FitApp
$docs = Split-Path -Parent $root                           # ...\Documents
$app  = Join-Path $docs 'FitAppApp'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'Node.js belum terpasang. Install dulu dari https://nodejs.org (versi LTS), lalu jalankan script ini lagi.' -ForegroundColor Red
  exit 1
}
Write-Host ("Node " + (node -v)) -ForegroundColor Green

# 1. Buat project Expo (template blank, supaya App.js dipakai)
if (-not (Test-Path $app)) {
  Write-Host 'Membuat project Expo (butuh beberapa menit)...' -ForegroundColor Cyan
  Set-Location $docs
  & npx.cmd --yes create-expo-app@latest FitAppApp --template blank
  if ($LASTEXITCODE -ne 0) { Write-Host 'Gagal membuat project.' -ForegroundColor Red; exit 1 }
} else {
  Write-Host 'Folder FitAppApp sudah ada, dipakai ulang.' -ForegroundColor Yellow
}

# 2. Install library yang dibutuhkan
Set-Location $app
Write-Host 'Memasang library...' -ForegroundColor Cyan
& npx.cmd expo install @react-native-async-storage/async-storage expo-image-picker expo-image-manipulator expo-location expo-keep-awake @expo/vector-icons
if ($LASTEXITCODE -ne 0) { Write-Host 'Gagal memasang library.' -ForegroundColor Red; exit 1 }
if ($WithGarmin) {
  Write-Host 'Memasang library Garmin / Health Connect...' -ForegroundColor Cyan
  & npx.cmd expo install expo-build-properties
  & npm.cmd install react-native-health-connect
  if ($LASTEXITCODE -ne 0) { Write-Host 'Gagal memasang react-native-health-connect.' -ForegroundColor Red; exit 1 }
}

# 3. Copy kode
Write-Host 'Menyalin kode...' -ForegroundColor Cyan
Copy-Item (Join-Path $root 'App.js') $app -Force
Copy-Item (Join-Path $root 'src') $app -Recurse -Force
Copy-Item (Join-Path $root 'eas.json') $app -Force

# 4. Siapkan app.json untuk build APK
$patchArgs = @((Join-Path $root 'scripts\patch-app-json.js'), (Join-Path $app 'app.json'))
if ($WithGarmin) { $patchArgs += '--garmin' }
& node @patchArgs

# 5. Siapkan .env server lokal (opsional)
$envFile = Join-Path $root 'server\.env'
if (-not (Test-Path $envFile)) {
  Copy-Item (Join-Path $root 'server\.env.example') $envFile
}

Write-Host ''
Write-Host 'SELESAI.' -ForegroundColor Green
Write-Host '  Tes cepat di HP (laptop harus nyala): double-click start-app.bat, scan QR pakai Expo Go.'
Write-Host '  Biar jalan tanpa laptop: jalankan deploy-cloud.ps1 lalu build-apk.ps1 (lihat README).'
