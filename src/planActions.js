// Perubahan jadwal yang diusulkan Coach. Semua perubahan berlaku untuk MINGGU INI saja:
// jadwal awal disimpan di plan.restore dan dikembalikan otomatis saat minggu berganti.
import { EXERCISES } from './data/exercises';
import { defaultsFor } from './data/plans';

export function weekKey(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

const clone = (o) => JSON.parse(JSON.stringify(o));

function weightsOf(days) {
  const w = {};
  days.forEach((d) => (d.exercises || []).forEach((e) => { if (e.weight) w[e.exerciseId] = e.weight; }));
  return w;
}

// Kembalikan jadwal awal; beban yang sudah diisi minggu ini tetap dipakai.
export function restoreBase(plan) {
  if (!plan.restore) return plan;
  const w = weightsOf(plan.days);
  const days = clone(plan.restore.days).map((d) => ({
    ...d,
    exercises: (d.exercises || []).map((e) => ({ ...e, weight: w[e.exerciseId] || e.weight || 0 })),
  }));
  const { restore, ...rest } = plan;
  return { ...rest, days };
}

const dayName = (d) => `${d.label} (${d.title})`;

export function describeAction(plan, a) {
  if (!a || !plan) return { ok: false, text: '' };
  const get = (id) => plan.days.find((d) => d.id === id);
  if (a.type === 'swap_days') {
    const A = get(a.a), B = get(a.b);
    if (!A || !B || A === B) return { ok: false, text: 'Hari yang diusulkan tidak ada di jadwalmu.' };
    return { ok: true, text: `Tukar ${dayName(A)} dengan ${dayName(B)}. Berlaku minggu ini saja.` };
  }
  if (a.type === 'lighten') {
    const D = get(a.day);
    if (!D || D.rest) return { ok: false, text: 'Hari yang diusulkan bukan hari latihan.' };
    return { ok: true, text: `Kurangi ${Math.abs(a.setsDelta)} set per gerakan di ${dayName(D)}. Berlaku minggu ini saja.` };
  }
  if (a.type === 'replace_exercise') {
    const D = get(a.day);
    const rm = D && D.exercises.find((e) => e.exerciseId === a.remove);
    if (!D || !rm || !EXERCISES[a.add] || D.exercises.some((e) => e.exerciseId === a.add)) {
      return { ok: false, text: 'Penggantian gerakan tidak bisa diterapkan.' };
    }
    return { ok: true, text: `Di ${dayName(D)}: ganti ${EXERCISES[a.remove].name} dengan ${EXERCISES[a.add].name}. Berlaku minggu ini saja.` };
  }
  return { ok: false, text: '' };
}

export function applyAction(plan, a) {
  if (!describeAction(plan, a).ok) return plan;
  const next = clone(plan);
  if (!next.restore) next.restore = { weekKey: weekKey(), days: clone(plan.days) };
  const get = (id) => next.days.find((d) => d.id === id);

  if (a.type === 'swap_days') {
    const A = get(a.a), B = get(a.b);
    const pick = (d) => ({ title: d.title, exercises: d.exercises, rest: d.rest, stepGoal: d.stepGoal });
    const pa = pick(A), pb = pick(B);
    const assign = (d, p) => {
      d.title = p.title;
      d.exercises = p.exercises;
      if (p.rest) {
        d.rest = true;
        d.stepGoal = p.stepGoal || 10000;
      } else {
        delete d.rest;
        delete d.stepGoal;
      }
    };
    assign(A, pb);
    assign(B, pa);
  } else if (a.type === 'lighten') {
    const D = get(a.day);
    D.exercises = D.exercises.map((e) => ({ ...e, sets: Math.max(1, e.sets + a.setsDelta) }));
  } else if (a.type === 'replace_exercise') {
    const D = get(a.day);
    D.exercises = D.exercises.map((e) =>
      e.exerciseId === a.remove ? { exerciseId: a.add, ...defaultsFor(a.add), weight: 0 } : e
    );
  }
  return next;
}
