# Deploy server AI ke Cloudflare Workers (gratis, selalu nyala, tanpa laptop).
#   cd $HOME\Documents\FitApp
#   powershell -ExecutionPolicy Bypass -File .\deploy-cloud.ps1
#
# Yang kamu butuhkan: akun Cloudflare gratis (https://dash.cloudflare.com/sign-up) dan API key Gemini.
# API key hanya kamu ketik di sini (tersembunyi) dan langsung dikirim ke Cloudflare sebagai secret.
# Tidak disimpan di file mana pun.

$ErrorActionPreference = 'Continue'  # stderr dari npx/wrangler tidak boleh menghentikan script; exit code dicek manual
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$docs = Split-Path -Parent $root
Set-Location $root

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'Node.js belum terpasang (https://nodejs.org).' -ForegroundColor Red; exit 1
}

$tokenFile = Join-Path $root 'server\app-token.txt'
if (-not (Test-Path $tokenFile)) {
  # Buat token acak otomatis kalau belum ada (file ini tidak masuk git)
  $bytes = New-Object byte[] 24
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $gen = [Convert]::ToBase64String($bytes).Replace('+','-').Replace('/','_').TrimEnd('=')
  Set-Content -Path $tokenFile -Value $gen -NoNewline
}
$token = (Get-Content $tokenFile -Raw).Trim()

Write-Host ''
Write-Host '[1/5] Login Cloudflare (browser akan terbuka, klik Allow)...' -ForegroundColor Cyan
& npx.cmd --yes wrangler@latest login
if ($LASTEXITCODE -ne 0) { Write-Host 'Login gagal.' -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host '[2/5] Mengunggah server...' -ForegroundColor Cyan
Write-Host '      (Kalau ada pertanyaan, mis. nama subdomain workers.dev, jawab di sini lalu Enter.' -ForegroundColor Yellow
Write-Host '       Nama subdomain bebas: huruf kecil, angka, tanda minus. Contoh: bahut-fit)' -ForegroundColor Yellow
# output tampil langsung (supaya pertanyaan wrangler terlihat) sambil disimpan buat mencari alamat server
& npx.cmd --yes wrangler@latest deploy | Tee-Object -Variable outLines
$out = ($outLines | Out-String)
if ($LASTEXITCODE -ne 0) {
  if ($out -match 'register a workers\.dev subdomain') {
    Write-Host ''
    Write-Host 'Akun Cloudflare kamu belum punya subdomain workers.dev.' -ForegroundColor Yellow
    Write-Host 'Buka https://dash.cloudflare.com lalu menu Workers & Pages, ikuti onboarding untuk memilih subdomain' -ForegroundColor Yellow
    Write-Host '(nama bebas, mis. bahut-fit). Setelah itu jalankan script ini lagi.' -ForegroundColor Yellow
    if ($out -match 'https://dash\.cloudflare\.com/[A-Za-z0-9/\-]+onboarding') { Write-Host ('Link langsung: ' + $Matches[0]) -ForegroundColor Yellow }
  } else {
    Write-Host 'Deploy gagal. Kirim pesan errornya ke Claude.' -ForegroundColor Red
  }
  exit 1
}
$url = $null
if ($out -match 'https://[A-Za-z0-9\.\-]+\.workers\.dev') { $url = $Matches[0] }
if (-not $url) {
  $url = Read-Host 'Alamat server tidak terdeteksi. Salin alamat https://...workers.dev dari output di atas, lalu tempel di sini'
}
$url = $url.Trim().TrimEnd('/')

Write-Host ''
Write-Host '[3/5] Menyimpan token aplikasi (otomatis)...' -ForegroundColor Cyan
$token | & npx.cmd --yes wrangler@latest secret put APP_TOKEN
if ($LASTEXITCODE -ne 0) { Write-Host 'Gagal menyimpan APP_TOKEN.' -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host '[4/5] API key Gemini' -ForegroundColor Cyan
Write-Host '      Buat di https://aistudio.google.com/apikey (tombol Create API key).'
$secure = Read-Host 'Tempel API key (tidak akan terlihat saat diketik)' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
if ([string]::IsNullOrWhiteSpace($plain)) { Write-Host 'API key kosong, dibatalkan.' -ForegroundColor Red; exit 1 }
$plain.Trim() | & npx.cmd --yes wrangler@latest secret put GEMINI_API_KEY
$plain = $null
if ($LASTEXITCODE -ne 0) { Write-Host 'Gagal menyimpan API key.' -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host '[5/5] Mengecek server...' -ForegroundColor Cyan
Start-Sleep -Seconds 3
try {
  $h = Invoke-RestMethod -Uri "$url/health" -TimeoutSec 20
  if ($h.ok -and $h.hasKey) { Write-Host 'Server cloud hidup dan API key terisi.' -ForegroundColor Green }
  else { Write-Host 'Server hidup tapi API key belum terbaca. Jalankan script ini lagi.' -ForegroundColor Yellow }
} catch {
  Write-Host "Belum bisa dijangkau ($($_.Exception.Message)). Tunggu 1 menit lalu buka $url/health di browser." -ForegroundColor Yellow
}

# Tulis alamat server ke config app, supaya tidak perlu diketik di HP
$cfg = Join-Path $docs 'FitAppApp\src\config.js'
$content = @"
// Default koneksi server. Bisa diubah dari dalam app: Lainnya > Profil > Koneksi server.
export const SERVER_URL = '$url';

// Token ini sama dengan server/app-token.txt. Jangan dibagikan.
export const APP_TOKEN = '$token';
"@
foreach ($target in @($cfg, (Join-Path $root 'src\config.js'))) {
  if (Test-Path (Split-Path $target -Parent)) { Set-Content -Path $target -Value $content -Encoding UTF8 }
}

Write-Host ''
Write-Host "SELESAI. Alamat server cloud kamu: $url" -ForegroundColor Green
Write-Host 'Alamat dan token sudah ditulis ke config app. Langkah berikut: build-apk.ps1'
