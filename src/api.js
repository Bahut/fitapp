import { SERVER_URL as DEFAULT_URL, APP_TOKEN as DEFAULT_TOKEN } from './config';
import { loadSettings } from './storage';

const PLACEHOLDER_URL = 'http://192.168.1.10:3000';

export async function getServerConfig() {
  const s = await loadSettings();
  const url = (s.serverUrl || DEFAULT_URL || '').trim().replace(/\/+$/, '');
  const token = (s.appToken ?? DEFAULT_TOKEN ?? '').trim();
  const configured = !!url && url !== PLACEHOLDER_URL;
  return { url, token, configured };
}

const NOT_CONFIGURED =
  'Server belum diatur. Buka Lainnya > Profil > Koneksi server, isi alamat server dan token, lalu tekan Tes koneksi.';

async function request(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
    return data;
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new Error('Server tidak merespons. Pastikan start-server.bat masih jalan dan HP satu WiFi dengan laptop.');
    }
    if (e.message && e.message.includes('Network request failed')) {
      throw new Error(
        'Tidak bisa terhubung ke server. Cek: (1) start-server.bat masih jalan, (2) alamat server benar, (3) HP dan laptop satu WiFi, (4) firewall Windows mengizinkan Node.js (Private networks).'
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

async function post(path, body, timeoutMs = 90000) {
  const { url, token, configured } = await getServerConfig();
  if (!configured) throw new Error(NOT_CONFIGURED);
  return request(
    url + path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-app-token': token },
      body: JSON.stringify(body),
    },
    timeoutMs
  );
}

// Tes koneksi: cek server hidup, API key terisi, dan token cocok
export async function testConnection(urlOverride, tokenOverride) {
  const cfg = await getServerConfig();
  const url = (urlOverride ?? cfg.url).trim().replace(/\/+$/, '');
  const token = (tokenOverride ?? cfg.token).trim();
  if (!url) throw new Error('Alamat server kosong.');
  const health = await request(url + '/health', { method: 'GET' }, 8000);
  // cek token dengan request kosong: 401 = token salah, 400 = token benar
  const res = await fetch(url + '/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-app-token': token },
    body: '{}',
  }).catch(() => null);
  if (res && res.status === 401) throw new Error('Server terhubung, tapi TOKEN salah. Samakan dengan APP_TOKEN di server\\.env.');
  if (!health.hasKey) throw new Error('Server terhubung, tapi GEMINI_API_KEY belum diisi di server.');
  return health;
}

export const analyzeFood = (imageBase64, mediaType, note) => post('/food', { imageBase64, mediaType, note });
export const askCoach = (messages, context, library) => post('/coach', { messages, context, library });
export const generatePlan = (payload) => post('/plan', payload);
