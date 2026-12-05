// Logika server FitApp (dipakai oleh server lokal Node dan oleh Cloudflare Worker).
// Hanya memakai fetch standar, tanpa API khusus Node.

export const DEFAULT_MODEL = 'gemini-3.6-flash';
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
export const ROUTES = ['/food', '/coach', '/plan'];

// ---------- util ----------
function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) throw new Error('Respons AI bukan JSON.');
  return JSON.parse(text.slice(start, end + 1));
}

const num = (v, min = 0, max = 100000) => {
  const n = Number(v);
  if (!isFinite(n)) return 0;
  return Math.min(max, Math.max(min, Math.round(n * 10) / 10));
};

// Konversi pesan format {role, content} (teks atau blok teks/gambar) ke format Gemini
function toGeminiContents(messages) {
  return messages.map((m) => {
    const blocks = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content;
    const parts = blocks.map((b) =>
      b.type === 'image'
        ? { inlineData: { mimeType: b.source.media_type, data: b.source.data } }
        : { text: b.text }
    );
    return { role: m.role === 'assistant' ? 'model' : 'user', parts };
  });
}

// Memanggil Gemini. Semua endpoint kita meminta JSON, jadi pakai mode JSON.
async function callClaude(env, { system, messages, max_tokens = 1024 }) {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY belum diisi di server.');
  const primary = env.GEMINI_MODEL || DEFAULT_MODEL;
  // Urutan percobaan: model utama (2x), lalu model cadangan kalau Google lagi penuh (503/429/500).
  const models = [primary, primary, ...FALLBACK_MODELS.filter((m) => m !== primary)];
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: toGeminiContents(messages),
    // ruang ekstra karena model bisa memakai token untuk "berpikir" sebelum menjawab
    generationConfig: { maxOutputTokens: Math.max(max_tokens, 4096), responseMimeType: 'application/json' },
  });
  let lastErr;
  for (let i = 0; i < models.length; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 700));
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${models[i]}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const busy = [429, 500, 502, 503, 504].includes(res.status);
      lastErr = new Error(
        res.status === 429
          ? 'Kuota Gemini habis atau terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
          : data?.error?.message || `Gemini API error ${res.status}`
      );
      if (busy) continue; // coba lagi / pindah model
      throw lastErr;
    }
    const cand = data.candidates && data.candidates[0];
    if (!cand || !cand.content || !cand.content.parts) {
      const why = (data.promptFeedback && data.promptFeedback.blockReason) || (cand && cand.finishReason) || 'kosong';
      throw new Error(`Gemini tidak memberi jawaban (${why}). Coba lagi atau ubah pertanyaan.`);
    }
    return cand.content.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('\n');
  }
  throw lastErr || new Error('Gemini tidak merespons.');
}

async function handleFood(body, env) {
  const { imageBase64, mediaType, note } = body;
  if (!imageBase64) throw Object.assign(new Error('Foto kosong.'), { status: 400 });
  const system =
    'Kamu ahli gizi. Analisis foto makanan, perkirakan jenis makanan, porsi (gram), dan kalori. ' +
    'Utamakan makanan Indonesia umum bila relevan. Jawab HANYA dengan JSON valid, tanpa teks lain, format: ' +
    '{"name":"nama singkat hidangan","items":[{"name":"komponen","grams":0,"kcal":0}],' +
    '"calories":0,"protein":0,"carbs":0,"sugar":0,"fat":0,"confidence":"rendah|sedang|tinggi","note":"catatan singkat soal asumsi porsi"}. ' +
    'calories/protein/carbs/sugar/fat adalah total seluruh piring (protein, carbs, sugar, fat dalam gram). sugar = total gula (termasuk gula tambahan, mis. pada minuman manis, saus, kecap) dan merupakan bagian dari carbs. ' +
    'Jika foto bukan makanan, isi items kosong dan semua angka 0.';
  const text = await callClaude(env, {
    system,
    max_tokens: 800,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 },
          },
          { type: 'text', text: note ? `Catatan dari pengguna: ${String(note).slice(0, 300)}` : 'Analisis makanan ini.' },
        ],
      },
    ],
  });
  const j = extractJson(text);
  return {
    name: String(j.name || 'Makanan').slice(0, 120),
    items: Array.isArray(j.items)
      ? j.items.slice(0, 12).map((i) => ({
          name: String(i.name || '').slice(0, 80),
          grams: num(i.grams, 0, 5000),
          kcal: num(i.kcal, 0, 5000),
        }))
      : [],
    calories: num(j.calories, 0, 6000),
    protein: num(j.protein, 0, 500),
    carbs: num(j.carbs, 0, 800),
    sugar: num(j.sugar, 0, 500),
    fat: num(j.fat, 0, 500),
    confidence: ['rendah', 'sedang', 'tinggi'].includes(j.confidence) ? j.confidence : 'sedang',
    note: String(j.note || '').slice(0, 300),
  };
}

const DAY_IDS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

// Pastikan aksi dari AI berbentuk benar sebelum dikirim ke app (app tetap meminta persetujuan pengguna)
function validateAction(a, library) {
  if (!a || typeof a !== 'object') return null;
  const ids = library && typeof library === 'object' ? Object.keys(library) : [];
  if (a.type === 'swap_days') {
    if (DAY_IDS.includes(a.a) && DAY_IDS.includes(a.b) && a.a !== a.b) return { type: 'swap_days', a: a.a, b: a.b };
  } else if (a.type === 'lighten') {
    const d = parseInt(a.setsDelta, 10);
    if (DAY_IDS.includes(a.day) && (d === -1 || d === -2)) return { type: 'lighten', day: a.day, setsDelta: d };
  } else if (a.type === 'replace_exercise') {
    if (DAY_IDS.includes(a.day) && ids.includes(a.remove) && ids.includes(a.add) && a.remove !== a.add) {
      return { type: 'replace_exercise', day: a.day, remove: a.remove, add: a.add };
    }
  }
  return null;
}

function coachSystem(context, library) {
  const libList = library && typeof library === 'object'
    ? Object.entries(library).map(([id, n]) => `${id}: ${n}`).join('\n')
    : '';
  return (
    'Kamu adalah pelatih gym dan gizi pribadi dalam aplikasi FitApp. Bicara dalam bahasa Indonesia santai, ' +
    'singkat, jelas, dan memotivasi tanpa lebay. Dasarkan saran pada DATA pengguna di bawah. ' +
    'Kalau data kurang, bilang apa yang kurang dan minta pengguna mencatat. ' +
    'Pegangan: untuk hipertrofi, 2-3 set x 10-12 reps per gerakan, progressive overload bertahap (naik ~2,5 kg ' +
    'setelah semua set mencapai batas atas reps). Penurunan BB sehat sekitar 0,25-1% BB per minggu; ' +
    'jangan sarankan defisit ekstrem atau kalori sangat rendah. Protein sekitar 1,6-2,2 g/kg BB untuk yang angkat beban. ' +
    'Estimasi body fat dari rumus Navy hanya perkiraan; lihat tren, bukan angka mutlak. ' +
    'Kamu bukan dokter: kalau ada nyeri tajam, cedera, atau kondisi medis, sarankan konsultasi tenaga medis. ' +
    'Jawab ringkas (maks sekitar 150 kata) kecuali diminta detail.\n\n' +
    'MENGATUR JADWAL: kamu bisa mengusulkan perubahan jadwal MINGGU INI saat pengguna bilang capek, sakit/nyeri, kurang waktu, ' +
    'atau ingin ganti sesi (mis. "hari ini capek, ganti push jadi pull atau leg day"). Pertimbangkan: otot yang sudah dilatih ' +
    'kemarin atau 2 hari terakhir (lihat workoutsLast21Days dan currentPlan, hindari melatih otot yang sama dua hari berturut-turut), ' +
    'sesi yang dilewati sebaiknya DITUKAR ke hari lain (bukan dihilangkan), dan kondisi pengguna. Kalau sangat lelah atau sakit, ' +
    'boleh menukar sesi dengan hari istirahat aktif (jalan kaki). todayId adalah id hari ini. Usulkan MAKSIMAL SATU aksi dan ' +
    'jelaskan alasannya singkat, lalu bilang pengguna bisa menekan tombol Terapkan.\n' +
    'Aksi yang tersedia:\n' +
    '{"type":"swap_days","a":"mon","b":"tue"}  menukar isi sesi dua hari\n' +
    '{"type":"lighten","day":"mon","setsDelta":-1}  kurangi set tiap gerakan di hari itu (-1 atau -2)\n' +
    '{"type":"replace_exercise","day":"mon","remove":"bench_press","add":"machine_chest_press"}  ganti satu gerakan, id harus dari daftar di bawah\n' +
    'Id hari: mon,tue,wed,thu,fri,sat,sun.\n\n' +
    'FORMAT JAWABAN: balas HANYA dengan JSON valid tanpa teks lain: {"reply":"teks jawaban untuk pengguna","action":null atau salah satu aksi di atas}. ' +
    'Pakai action null jika hanya mengobrol atau tidak perlu mengubah jadwal.\n\n' +
    (libList ? `DAFTAR GERAKAN (id: nama):\n${libList}\n\n` : '') +
    'DATA PENGGUNA (JSON):\n' +
    JSON.stringify(context || {}).slice(0, 30000)
  );
}

async function handleCoach(body, env) {
  const { messages, context, library } = body;
  if (!Array.isArray(messages) || messages.length === 0) {
    throw Object.assign(new Error('Pesan kosong.'), { status: 400 });
  }
  const clean = messages
    .slice(-20)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (clean.length && clean[0].role !== 'user') clean.shift();
  if (!clean.length) throw Object.assign(new Error('Pesan tidak valid.'), { status: 400 });
  const text = await callClaude(env, { system: coachSystem(context, library), messages: clean, max_tokens: 1000 });
  let reply = text.trim();
  let action = null;
  try {
    const j = extractJson(text);
    if (typeof j.reply === 'string' && j.reply.trim()) {
      reply = j.reply.trim();
      action = validateAction(j.action, library);
    }
  } catch (e) {
    // bukan JSON: pakai teks apa adanya, tanpa aksi
  }
  return { reply, action };
}

async function handlePlan(body, env) {
  const { context, library, daysPerWeek, goal, level, notes } = body;
  const dayIdsAll = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const restDays = Array.isArray(body.restDays) ? body.restDays.filter((d) => dayIdsAll.includes(d)) : [];
  if (!library || typeof library !== 'object') {
    throw Object.assign(new Error('Library gerakan kosong.'), { status: 400 });
  }
  const ids = Object.keys(library);
  const list = ids.map((id) => `${id}: ${library[id]}`).join('\n');
  const days = Math.min(6, Math.max(2, parseInt(daysPerWeek, 10) || 3));
  const system =
    'Kamu pelatih gym. Susun jadwal latihan mingguan HANYA memakai exerciseId dari daftar yang diberikan. ' +
    'Jawab HANYA JSON valid tanpa teks lain, format: ' +
    '{"days":[{"id":"mon","label":"Senin","title":"Push","exercises":[{"exerciseId":"bench_press","sets":3,"reps":"10-12","weight":0}]}],"summary":"penjelasan singkat 1-2 kalimat"}. ' +
    'id hari salah satu dari mon,tue,wed,thu,fri,sat,sun. Beri hari istirahat yang cukup (jangan latih otot sama dua hari berturut-turut). ' +
    'Gunakan 2-3 set dan 10-12 reps untuk gerakan angkat beban (plank pakai detik, mis. "30-45"). ' +
    '4-6 gerakan per hari. Isi weight dengan beban kerja terakhir pengguna kalau ada di data, kalau tidak isi 0. ' +
    `Jumlah hari latihan: ${days}.` +
    (restDays.length
      ? ` Hari istirahat (JANGAN dijadwalkan latihan, diisi jalan kaki ringan): ${restDays.join(', ')}. Hanya buat hari latihan di luar hari tersebut.`
      : '') +
    `\n\nDaftar exerciseId yang boleh dipakai:\n${list}\n\n` +
    `Tujuan: ${String(goal || 'umum').slice(0, 200)}\nLevel: ${String(level || 'pemula').slice(0, 50)}\n` +
    `Catatan (cedera/preferensi): ${String(notes || '-').slice(0, 300)}\n\nDATA PENGGUNA:\n` +
    JSON.stringify(context || {}).slice(0, 20000);
  const text = await callClaude(env, {
    system,
    max_tokens: 2000,
    messages: [{ role: 'user', content: 'Buatkan jadwal latihan mingguan untuk saya.' }],
  });
  const j = extractJson(text);
  const dayIds = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const outDays = (Array.isArray(j.days) ? j.days : [])
    .filter((d) => dayIds.includes(d.id) && !restDays.includes(d.id))
    .map((d) => ({
      id: d.id,
      label: String(d.label || d.id).slice(0, 20),
      title: String(d.title || '').slice(0, 80),
      exercises: (Array.isArray(d.exercises) ? d.exercises : [])
        .filter((e) => ids.includes(e.exerciseId))
        .slice(0, 8)
        .map((e) => ({
          exerciseId: e.exerciseId,
          sets: Math.min(5, Math.max(1, parseInt(e.sets, 10) || 3)),
          reps: String(e.reps || '10-12').slice(0, 10),
          weight: num(e.weight, 0, 500),
        })),
    }))
    .filter((d) => d.exercises.length > 0);
  if (!outDays.length) throw new Error('AI tidak menghasilkan jadwal yang valid. Coba lagi.');
  return { days: outDays, summary: String(j.summary || '').slice(0, 400) };
}


const routes = { '/food': handleFood, '/coach': handleCoach, '/plan': handlePlan };

export async function handle(path, body, env) {
  const fn = routes[path];
  if (!fn) throw Object.assign(new Error('Not found'), { status: 404 });
  return fn(body, env);
}

export function health(env) {
  return { ok: true, model: env.GEMINI_MODEL || DEFAULT_MODEL, hasKey: !!env.GEMINI_API_KEY };
}

// null = lolos, selain itu pesan error
export function authError(provided, env) {
  if (env.APP_TOKEN && provided !== env.APP_TOKEN) {
    return 'Token salah. Samakan token di app (Profil > Koneksi server) dengan APP_TOKEN di server.';
  }
  return null;
}
