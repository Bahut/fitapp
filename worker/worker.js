// Server FitApp versi cloud (Cloudflare Workers). Selalu menyala, tidak butuh laptop.
// Rahasia (GEMINI_API_KEY, APP_TOKEN) disimpan sebagai secret di Cloudflare, bukan di kode.
import { handle, health, authError, ROUTES } from '../server/core.mjs';

const json = (status, obj) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'GET' && path === '/health') return json(200, health(env));
    if (request.method !== 'POST' || !ROUTES.includes(path)) return json(404, { error: 'Not found' });

    // Di cloud, token WAJIB: tanpa itu siapa pun di internet bisa memakai kreditmu.
    if (!env.APP_TOKEN) return json(500, { error: 'APP_TOKEN belum diatur di server cloud. Jalankan deploy-cloud.ps1 lagi.' });
    const authErr = authError(request.headers.get('x-app-token'), env);
    if (authErr) return json(401, { error: authErr });

    try {
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json(400, { error: 'JSON tidak valid.' });
      }
      return json(200, await handle(path, body, env));
    } catch (e) {
      return json(e.status || 500, { error: e.message || 'Server error' });
    }
  },
};
