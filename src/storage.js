import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PLAN } from './data/defaultPlan';
import { buildPlan } from './data/plans';
import { weekKey, restoreBase } from './planActions';

const keys = {
  workouts: 'workouts_v1',
  body: 'body_v1',
  plan: 'plan_v1',
  food: 'food_v1',
  activities: 'activities_v1',
  profile: 'profile_v1',
};

async function load(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
const save = (key, data) => AsyncStorage.setItem(key, JSON.stringify(data));

export const loadWorkouts = () => load(keys.workouts, []);
export const saveWorkouts = (d) => save(keys.workouts, d);

export const loadBody = () => load(keys.body, []);
export const saveBody = (d) => save(keys.body, d);

// Jadwal lama (versi awal, belum punya field `template`) otomatis diganti ke jadwal baru,
// beban yang sudah diisi tetap dipertahankan.
export const loadPlan = async () => {
  const saved = await load(keys.plan, null);
  if (!saved) return DEFAULT_PLAN;
  if (!saved.template) {
    const w = {};
    (saved.days || []).forEach((d) => (d.exercises || []).forEach((e) => { if (e.weight) w[e.exerciseId] = e.weight; }));
    const migrated = buildPlan('ppl_ul5', w);
    await save(keys.plan, migrated);
    return migrated;
  }
  // perubahan dari Coach hanya berlaku minggu itu; minggu baru -> kembali ke jadwal awal
  if (saved.restore && saved.restore.weekKey !== weekKey()) {
    const restored = restoreBase(saved);
    await save(keys.plan, restored);
    return restored;
  }
  return saved;
};
export const savePlan = (d) => save(keys.plan, d);

export const loadFood = () => load(keys.food, []);
export const saveFood = (d) => save(keys.food, d);

export const loadActivities = () => load(keys.activities, []);
export const saveActivities = (d) => save(keys.activities, d);

// Pengaturan koneksi server: { serverUrl, appToken }
export const loadSettings = () => load('settings_v1', {});
export const saveSettings = (d) => save('settings_v1', d);

// langkah harian dari Garmin: { 'YYYY-MM-DD': jumlah }
export const loadSteps = () => load('steps_v1', {});
export const saveSteps = (d) => save('steps_v1', d);

export const DEFAULT_PROFILE = {
  goal: '',
  calorieTarget: 2000,
  daysPerWeek: 5,
  restDays: ['thu', 'sun'], // hari istirahat aktif (jalan kaki)
  stepGoal: 10000,
  level: 'pemula',
  notes: '',
};
export const loadProfile = async () => ({ ...DEFAULT_PROFILE, ...(await load(keys.profile, {})) });
export const saveProfile = (d) => save(keys.profile, d);
