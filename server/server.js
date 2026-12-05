// Server lokal FitApp (opsional, buat tes di laptop). Tanpa dependency: cukup Node 18+.
// Untuk dipakai tanpa menyalakan laptop, deploy versi cloud lewat deploy-cloud.ps1.
//
// Jalankan:  node server/server.js
// Konfigurasi lewat server/.env (lihat .env.example). Token otomatis dibaca dari server/app-token.txt.

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

// ---------- load .env sederhana ----------
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  }
} catch (e) {
  console.error('Gagal membaca .env:', e.message);
}

// token: dari .env/environment, kalau kosong dari app-token.txt
if (!process.env.APP_TOKEN) {
  try {
    process.env.APP_TOKEN = fs.readFileSync(path.join(__dirname, 'app-token.txt'), 'utf8').trim();
  } catch (e) { /* tidak ada */ }
}

const PORT = parseInt(process.env.PORT || '3000', 10);
const MAX_BODY = 15 * 1024 * 1024;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Request terlalu besar.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (e) {
        reject(Object.assign(new Error('JSON tidak valid.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, obj) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

(async () => {
  const core = await import('./core.mjs');
  const env = process.env;

  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/health') return send(res, 200, core.health(env));
      if (req.method !== 'POST' || !core.ROUTES.includes(req.url)) return send(res, 404, { error: 'Not found' });
      const authErr = core.authError(req.headers['x-app-token'], env);
      if (authErr) return send(res, 401, { error: authErr });
      const body = await readBody(req);
      send(res, 200, await core.handle(req.url, body, env));
    } catch (e) {
      console.error(new Date().toISOString(), req.url, e.message);
      send(res, e.status || 500, { error: e.message || 'Server error' });
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FitApp server lokal jalan di port ${PORT} (model: ${env.GEMINI_MODEL || core.DEFAULT_MODEL})`);
    if (!env.GEMINI_API_KEY) console.log('PERINGATAN: GEMINI_API_KEY belum diisi di server/.env.');
    if (!env.APP_TOKEN) console.log('PERINGATAN: APP_TOKEN kosong, siapa pun di WiFi yang sama bisa memakai server ini.');
    console.log('Alamat untuk app (Profil > Koneksi server):');
    for (const list of Object.values(os.networkInterfaces())) {
      for (const i of list || []) {
        if (i.family === 'IPv4' && !i.internal) console.log(`  http://${i.address}:${PORT}`);
      }
    }
  });
})();
