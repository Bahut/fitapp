// Template jadwal latihan. Semua bisa diubah di app (tombol Edit).
const REPS = {
  deadlift: '8-10',
  plank: '30-45',
  calf_raise: '12-15',
  crunch: '15-20',
  hanging_leg_raise: '10-15',
  russian_twist: '20-30',
  shrug: '10-12',
};
const SETS = { plank: 2, crunch: 2, hanging_leg_raise: 2, russian_twist: 2, rear_delt_fly: 2, calf_raise: 3 };

const DAY_LABEL = { mon: 'Senin', tue: 'Selasa', wed: 'Rabu', thu: 'Kamis', fri: 'Jumat', sat: 'Sabtu', sun: 'Minggu' };

const REST = { rest: true };

export const TEMPLATES = {
  ppl_ul5: {
    name: 'PPL + Upper/Lower (5 hari)',
    desc: 'Latihan Senin, Selasa, Rabu, Jumat, Sabtu. Kamis dan Minggu istirahat aktif: jalan 10.000 langkah.',
    days: [
      ['mon', 'Push (Dada, Bahu, Trisep)', ['bench_press', 'incline_db_press', 'shoulder_press', 'lateral_raise', 'triceps_pushdown', 'overhead_triceps']],
      ['tue', 'Pull (Punggung, Bisep)', ['lat_pulldown', 'barbell_row', 'seated_row', 'face_pull', 'barbell_curl', 'hammer_curl']],
      ['wed', 'Legs & Core', ['squat', 'leg_press', 'romanian_deadlift', 'leg_curl', 'calf_raise', 'plank']],
      ['thu', 'Istirahat aktif', [], REST],
      ['fri', 'Upper Body', ['ohp', 'db_bench', 'db_row', 'rear_delt_fly', 'skullcrusher', 'preacher_curl']],
      ['sat', 'Lower Body', ['deadlift', 'lunge', 'leg_extension', 'hip_thrust', 'calf_raise', 'hanging_leg_raise']],
      ['sun', 'Istirahat aktif', [], REST],
    ],
  },
  fullbody3: {
    name: 'Full Body 3 hari',
    desc: 'Senin, Rabu, Jumat. Cocok untuk pemula, seluruh badan tiap sesi.',
    days: [
      ['mon', 'Full Body A', ['squat', 'bench_press', 'barbell_row', 'lateral_raise', 'triceps_pushdown', 'plank']],
      ['wed', 'Full Body B', ['romanian_deadlift', 'incline_db_press', 'lat_pulldown', 'shoulder_press', 'barbell_curl', 'crunch']],
      ['fri', 'Full Body C', ['leg_press', 'db_bench', 'seated_row', 'rear_delt_fly', 'hammer_curl', 'hanging_leg_raise']],
    ],
  },
  ppl3: {
    name: 'Push / Pull / Legs 3 hari',
    desc: 'Senin, Rabu, Jumat. Satu putaran PPL per minggu.',
    days: [
      ['mon', 'Push', ['bench_press', 'incline_db_press', 'shoulder_press', 'lateral_raise', 'triceps_pushdown']],
      ['wed', 'Pull', ['lat_pulldown', 'barbell_row', 'seated_row', 'face_pull', 'barbell_curl']],
      ['fri', 'Legs & Core', ['squat', 'leg_press', 'romanian_deadlift', 'leg_curl', 'calf_raise', 'plank']],
    ],
  },
  upperlower4: {
    name: 'Upper / Lower 4 hari',
    desc: 'Senin, Selasa, Kamis, Jumat. Atas dan bawah bergantian.',
    days: [
      ['mon', 'Upper A', ['bench_press', 'barbell_row', 'ohp', 'lat_pulldown', 'barbell_curl', 'triceps_pushdown']],
      ['tue', 'Lower A', ['squat', 'romanian_deadlift', 'leg_press', 'leg_curl', 'calf_raise', 'plank']],
      ['thu', 'Upper B', ['incline_db_press', 'seated_row', 'shoulder_press', 'pullup', 'hammer_curl', 'skullcrusher']],
      ['fri', 'Lower B', ['deadlift', 'lunge', 'leg_extension', 'hip_thrust', 'calf_raise', 'hanging_leg_raise']],
    ],
  },
  ppl6: {
    name: 'Push / Pull / Legs 6 hari',
    desc: 'Senin sampai Sabtu. Volume tinggi untuk yang sudah terbiasa.',
    days: [
      ['mon', 'Push A', ['bench_press', 'incline_db_press', 'ohp', 'lateral_raise', 'triceps_pushdown', 'overhead_triceps']],
      ['tue', 'Pull A', ['deadlift', 'lat_pulldown', 'barbell_row', 'face_pull', 'barbell_curl', 'hammer_curl']],
      ['wed', 'Legs A', ['squat', 'leg_press', 'romanian_deadlift', 'leg_curl', 'calf_raise', 'plank']],
      ['thu', 'Push B', ['incline_bench', 'db_bench', 'shoulder_press', 'cable_crossover', 'skullcrusher', 'lateral_raise']],
      ['fri', 'Pull B', ['pullup', 'db_row', 'seated_row', 'rear_delt_fly', 'shrug', 'preacher_curl']],
      ['sat', 'Legs B', ['hip_thrust', 'bulgarian', 'leg_extension', 'leg_curl', 'calf_raise', 'hanging_leg_raise']],
    ],
  },
  bro5: {
    name: 'Body Part Split 5 hari',
    desc: 'Senin sampai Jumat. Satu bagian tubuh per hari.',
    days: [
      ['mon', 'Dada', ['bench_press', 'incline_db_press', 'chest_fly', 'cable_crossover', 'pushup']],
      ['tue', 'Punggung', ['deadlift', 'lat_pulldown', 'barbell_row', 'seated_row', 'db_row']],
      ['wed', 'Bahu', ['ohp', 'lateral_raise', 'shoulder_press', 'rear_delt_fly', 'shrug']],
      ['thu', 'Lengan', ['barbell_curl', 'hammer_curl', 'preacher_curl', 'close_grip_bench', 'skullcrusher', 'triceps_pushdown']],
      ['fri', 'Kaki & Core', ['squat', 'leg_press', 'romanian_deadlift', 'leg_extension', 'leg_curl', 'calf_raise', 'plank']],
    ],
  },
};

// existingWeights: { exerciseId: kg } supaya beban yang sudah diisi tidak hilang saat ganti template
export function buildPlan(key, existingWeights = {}) {
  const t = TEMPLATES[key] || TEMPLATES.ppl3;
  return {
    template: key,
    days: t.days.map(([id, title, ids, opts]) => ({
      id,
      label: DAY_LABEL[id],
      title,
      ...(opts?.rest ? { rest: true, stepGoal: 10000 } : {}),
      exercises: ids.map((exerciseId) => ({
        exerciseId,
        sets: SETS[exerciseId] || 3,
        reps: REPS[exerciseId] || '10-12',
        weight: existingWeights[exerciseId] || 0,
      })),
    })),
  };
}

export const DAY_IDS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY_LABELS = DAY_LABEL;

export function defaultsFor(exerciseId) {
  return { sets: SETS[exerciseId] || 3, reps: REPS[exerciseId] || '10-12' };
}
