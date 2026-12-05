// Mengumpulkan data pengguna jadi ringkasan JSON yang dikirim ke AI coach.
import {
  loadWorkouts, loadBody, loadFood, loadActivities, loadPlan, loadProfile, loadSteps,
} from './storage';
import { EXERCISES } from './data/exercises';

const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const daysAgo = (n) => Date.now() - n * 86400000;

export async function buildContext() {
  const [workouts, body, food, activities, plan, profile, steps] = await Promise.all([
    loadWorkouts(), loadBody(), loadFood(), loadActivities(), loadPlan(), loadProfile(), loadSteps(),
  ]);

  // Latihan 21 hari terakhir, dikelompokkan per hari
  const wByDay = {};
  workouts
    .filter((w) => new Date(w.date).getTime() >= daysAgo(21))
    .forEach((w) => {
      const k = dayKey(w.date);
      (wByDay[k] = wByDay[k] || []).push(`${w.exercise} ${w.weight}kg x${w.reps}`);
    });

  // Makan 7 hari terakhir: total per hari
  const fByDay = {};
  food
    .filter((f) => new Date(f.date).getTime() >= daysAgo(7))
    .forEach((f) => {
      const k = dayKey(f.date);
      const t = (fByDay[k] = fByDay[k] || { kcal: 0, protein: 0, carbs: 0, sugar: 0, fat: 0, meals: [] });
      t.kcal += f.calories || 0;
      t.protein += f.protein || 0;
      t.carbs += f.carbs || 0;
      t.sugar += f.sugar || 0;
      t.fat += f.fat || 0;
      t.meals.push(`${f.name} (${f.calories} kkal)`);
    });

  return {
    today: dayKey(new Date()),
    profile,
    bodyLog: body.slice(0, 14).map((b) => ({
      date: dayKey(b.date), weightKg: b.weight, bodyFatPct: b.bodyFat, waistCm: b.waist, heightCm: b.height,
    })),
    workoutsLast21Days: wByDay,
    foodLast7Days: fByDay,
    dailySteps: Object.fromEntries(Object.entries(steps).sort().slice(-7)),
    recentActivities: activities.slice(0, 8).map((a) => ({
      date: dayKey(a.date), type: a.type, km: Math.round((a.distance / 1000) * 100) / 100,
      minutes: Math.round(a.duration / 60),
    })),
    todayId: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()],
    planChangedByCoachThisWeek: !!plan.restore,
    currentPlan: plan.days.map((d) => ({
      id: d.id,
      day: d.label,
      title: d.title,
      restDay: !!d.rest,
      stepGoal: d.rest ? d.stepGoal : undefined,
      exercises: d.rest ? [] : d.exercises.map((e) => `${EXERCISES[e.exerciseId]?.name || e.exerciseId} ${e.sets}x${e.reps} @${e.weight || '?'}kg`),
    })),
  };
}

export function libraryForServer() {
  const out = {};
  Object.entries(EXERCISES).forEach(([id, e]) => {
    out[id] = `${e.name} (${e.muscle})`;
  });
  return out;
}
