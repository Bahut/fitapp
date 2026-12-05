import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, Modal, Image, StyleSheet, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EXERCISES, GROUPS, IMAGE_BASE } from '../data/exercises';
import { TEMPLATES, buildPlan, defaultsFor } from '../data/plans';
import { loadPlan, savePlan, loadWorkouts, saveWorkouts, loadSteps, saveSteps } from '../storage';
import { restoreBase } from '../planActions';
import { C, R } from '../theme';
import { Screen, Card, Btn, Chip, Section, Muted, Bold, Bar } from '../ui';

const DAY_IDX = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };
const dateOfDay = (id) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + (DAY_IDX[id] ?? 0));
  return d;
};
const dkey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const maxReps = (reps) => {
  const nums = String(reps).match(/\d+/g);
  return nums ? parseInt(nums[nums.length - 1], 10) : 12;
};
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const REST_SECONDS = 90;

export default function PlanScreen() {
  const [plan, setPlan] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [dayIdx, setDayIdx] = useState(0);
  const [edit, setEdit] = useState(false);
  const [detail, setDetail] = useState(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [repsInput, setRepsInput] = useState({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerGroup, setPickerGroup] = useState('semua');
  const [templateOpen, setTemplateOpen] = useState(false);
  const [rest, setRest] = useState(0);
  const [steps, setSteps] = useState({});
  const [stepInput, setStepInput] = useState('');
  const timer = useRef(null);

  useEffect(() => {
    loadPlan().then((p) => {
      setPlan(p);
      // buka langsung hari ini
      const idx = p.days.findIndex((d) => d.id === ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()]);
      if (idx >= 0) setDayIdx(idx);
    });
    loadWorkouts().then(setWorkouts);
    loadSteps().then(setSteps);
    return () => clearInterval(timer.current);
  }, []);

  if (!plan) return <Screen title="Jadwal"><Muted>Memuat...</Muted></Screen>;

  const day = plan.days[Math.min(dayIdx, plan.days.length - 1)];
  const di = plan.days.indexOf(day);
  const isRest = !!day.rest;
  const goal = day.stepGoal || 10000;
  const dayDate = dateOfDay(day.id);
  const isFuture = dayDate.getTime() > Date.now();
  const daySteps = steps[dkey(dayDate)] || 0;

  const updateMeta = (patch) =>
    persist({ ...plan, days: plan.days.map((d, i) => (i === di ? { ...d, ...patch } : d)) });

  const saveDaySteps = async () => {
    const n = parseInt(stepInput.replace(/\D/g, ''), 10);
    if (!n && n !== 0) return Alert.alert('Isi jumlah langkah');
    const next = { ...steps, [dkey(dayDate)]: n };
    setSteps(next);
    await saveSteps(next);
    setStepInput('');
  };

  const persist = async (next) => {
    setPlan(next);
    await savePlan(next);
  };
  const updateDay = (fn) =>
    persist({ ...plan, days: plan.days.map((d, i) => (i === di ? { ...d, exercises: fn(d.exercises) } : d)) });
  const updateEx = (idx, patch) =>
    updateDay((list) => list.map((e, i) => (i === idx ? { ...e, ...patch } : e)));

  const startRest = () => {
    clearInterval(timer.current);
    setRest(REST_SECONDS);
    timer.current = setInterval(() => {
      setRest((r) => {
        if (r <= 1) {
          clearInterval(timer.current);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  };

  const doneToday = (id) =>
    workouts.filter((w) => w.exercise === EXERCISES[id].name && sameDay(w.date, new Date())).length;

  const suggestion = (item) => {
    const last = workouts.find((w) => w.exercise === EXERCISES[item.exerciseId].name);
    if (!last) return null;
    if (last.weight >= item.weight && last.reps >= maxReps(item.reps)) {
      return { up: true, text: `Terakhir ${last.weight} kg x ${last.reps}. Coba naik ke ${last.weight + 2.5} kg.` };
    }
    return { up: false, text: `Terakhir: ${last.weight} kg x ${last.reps} reps` };
  };

  const logSet = async (item) => {
    const reps = parseInt(repsInput[item.exerciseId], 10) || maxReps(item.reps);
    const entry = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      exercise: EXERCISES[item.exerciseId].name,
      weight: item.weight,
      reps,
    };
    const next = [entry, ...workouts];
    setWorkouts(next);
    await saveWorkouts(next);
    startRest();
  };

  const addExercise = (id) => {
    if (day.exercises.some((e) => e.exerciseId === id)) return Alert.alert('Sudah ada di hari ini');
    updateDay((list) => [...list, { exerciseId: id, ...defaultsFor(id), weight: 0 }]);
    setPickerOpen(false);
  };

  const applyTemplate = (key) => {
    Alert.alert('Ganti jadwal?', `Jadwal sekarang diganti dengan "${TEMPLATES[key].name}". Beban yang sudah kamu isi dipertahankan.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Ganti',
        onPress: async () => {
          const w = {};
          plan.days.forEach((d) => d.exercises.forEach((e) => { if (e.weight) w[e.exerciseId] = e.weight; }));
          await persist(buildPlan(key, w));
          setDayIdx(0);
          setTemplateOpen(false);
        },
      },
    ]);
  };

  const open = (id) => {
    setImgIdx(0);
    setImgFailed(false);
    setDetail(id);
  };
  const dEx = detail ? EXERCISES[detail] : null;
  const pickerList = Object.entries(EXERCISES).filter(([, e]) => pickerGroup === 'semua' || e.group === pickerGroup);

  return (
    <View style={{ flex: 1 }}>
      <Screen
        title="Jadwal"
        subtitle={day.title}
        right={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => setTemplateOpen(true)} style={styles.iconBtn}>
              <Ionicons name="albums-outline" size={20} color={C.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setEdit(!edit)} style={[styles.iconBtn, edit && { backgroundColor: C.accent }]}>
              <Ionicons name={edit ? 'checkmark' : 'create-outline'} size={20} color={edit ? C.accentText : C.text} />
            </TouchableOpacity>
          </View>
        }
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14, flexGrow: 0 }}>
          {plan.days.map((d, i) => (
            <Chip key={d.id} label={d.label} active={i === di} onPress={() => setDayIdx(i)} />
          ))}
        </ScrollView>

        {plan.restore && (
          <Card style={{ borderColor: C.warn, paddingVertical: 12 }}>
            <Text style={{ color: C.warn, fontWeight: '700' }}>Jadwal minggu ini diubah Coach</Text>
            <Muted style={{ marginVertical: 6 }}>Otomatis kembali ke jadwal awal di hari Senin.</Muted>
            <Btn small variant="ghost" title="Kembalikan sekarang" onPress={() => persist(restoreBase(plan))} />
          </Card>
        )}
        {isRest ? (
          <Card>
            <Muted>ISTIRAHAT AKTIF · {dayDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</Muted>
            <Text style={styles.stepBig}>
              {daySteps.toLocaleString('id-ID')}{' '}
              <Text style={styles.stepUnit}>/ {goal.toLocaleString('id-ID')} langkah</Text>
            </Text>
            <View style={{ marginVertical: 10 }}>
              <Bar value={daySteps} max={goal} color={daySteps >= goal ? C.ok : C.accent} height={10} />
            </View>
            <Text style={{ color: daySteps >= goal ? C.ok : C.sub, fontWeight: '700' }}>
              {daySteps >= goal
                ? 'Target tercapai 🎉'
                : isFuture
                ? 'Belum hari ini'
                : `Kurang ${(goal - daySteps).toLocaleString('id-ID')} langkah`}
            </Text>

            {edit ? (
              <View style={{ marginTop: 14 }}>
                <Muted style={{ marginBottom: 6 }}>TARGET LANGKAH</Muted>
                <TextInput
                  style={styles.small}
                  keyboardType="numeric"
                  defaultValue={String(goal)}
                  placeholderTextColor={C.sub}
                  onEndEditing={(e) => updateMeta({ stepGoal: parseInt(e.nativeEvent.text, 10) || 10000 })}
                />
                <Btn style={{ marginTop: 12 }} variant="ghost" icon="barbell" title="Jadikan hari latihan" onPress={() => updateMeta({ rest: false })} />
              </View>
            ) : (
              !isFuture && (
                <View style={[styles.logRow, { marginTop: 14 }]}>
                  <TextInput
                    style={[styles.small, { flex: 1 }]}
                    placeholder="Langkah dari jam/HP"
                    placeholderTextColor={C.sub}
                    keyboardType="numeric"
                    value={stepInput}
                    onChangeText={setStepInput}
                  />
                  <Btn small title="Simpan" onPress={saveDaySteps} />
                </View>
              )
            )}
          </Card>
        ) : null}
        {isRest && !edit && (
          <Card>
            <Bold style={{ marginBottom: 6 }}>Tips jalan 10.000 langkah</Bold>
            <Text style={styles.tip}>• Setara sekitar 7-8 km. Cicil saja: 30 menit pagi, 30 menit sore, plus jalan 10 menit setelah makan.</Text>
            <Text style={styles.tip}>• Pace santai, masih bisa mengobrol. Ini pemulihan, bukan latihan berat.</Text>
            <Text style={styles.tip}>• Ambil angka langkah dari Garmin Connect lalu ketik di atas, atau pakai Lainnya → Garmin kalau sudah disambungkan.</Text>
            <Text style={styles.tip}>• Mau rekam rute dengan GPS? Pakai tab Aktivitas → Jalan.</Text>
          </Card>
        )}
        {!isRest && day.exercises.map((item, idx) => {
          const ex = EXERCISES[item.exerciseId];
          if (!ex) return null;
          const done = doneToday(item.exerciseId);
          const hint = suggestion(item);
          return (
            <Card key={item.exerciseId}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <TouchableOpacity style={{ flex: 1 }} onPress={() => open(item.exerciseId)}>
                  <Text style={styles.exName}>{ex.name}</Text>
                  <Muted>{GROUPS[ex.group]} · {ex.muscle}</Muted>
                </TouchableOpacity>
                {edit ? (
                  <TouchableOpacity onPress={() => updateDay((l) => l.filter((_, i) => i !== idx))} hitSlop={10}>
                    <Ionicons name="trash-outline" size={22} color={C.danger} />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => open(item.exerciseId)} hitSlop={10}>
                    <Ionicons name="information-circle-outline" size={22} color={C.sub} />
                  </TouchableOpacity>
                )}
              </View>

              {edit ? (
                <View style={styles.editRow}>
                  <View style={styles.stepper}>
                    <TouchableOpacity onPress={() => updateEx(idx, { sets: Math.max(1, item.sets - 1) })}>
                      <Ionicons name="remove-circle" size={28} color={C.sub} />
                    </TouchableOpacity>
                    <Text style={styles.stepVal}>{item.sets} set</Text>
                    <TouchableOpacity onPress={() => updateEx(idx, { sets: Math.min(8, item.sets + 1) })}>
                      <Ionicons name="add-circle" size={28} color={C.accent} />
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={styles.repsEdit}
                    defaultValue={item.reps}
                    placeholder="10-12"
                    placeholderTextColor={C.sub}
                    onEndEditing={(e) => updateEx(idx, { reps: e.nativeEvent.text || '10-12' })}
                  />
                  <Muted>reps</Muted>
                </View>
              ) : (
                <>
                  <View style={styles.targetRow}>
                    <Text style={styles.target}>{item.sets} × {item.reps}</Text>
                    <Muted>{done}/{item.sets} set hari ini</Muted>
                  </View>
                  <Bar value={done} max={item.sets} color={done >= item.sets ? C.ok : C.accent} height={6} />

                  <View style={styles.logRow}>
                    <TextInput
                      style={[styles.small, { flex: 1 }]}
                      placeholder="kg"
                      placeholderTextColor={C.sub}
                      keyboardType="numeric"
                      defaultValue={item.weight ? String(item.weight) : ''}
                      onEndEditing={(e) => updateEx(idx, { weight: parseFloat(e.nativeEvent.text) || 0 })}
                    />
                    <TextInput
                      style={[styles.small, { width: 74 }]}
                      placeholder={String(maxReps(item.reps))}
                      placeholderTextColor={C.sub}
                      keyboardType="numeric"
                      value={repsInput[item.exerciseId] || ''}
                      onChangeText={(t) => setRepsInput({ ...repsInput, [item.exerciseId]: t })}
                    />
                    <Btn title="Catat set" small onPress={() => logSet(item)} />
                  </View>
                  {hint && (
                    <Text style={[styles.hint, hint.up && { color: C.warn }]}>
                      {hint.up ? '⬆ ' : ''}{hint.text}
                    </Text>
                  )}
                </>
              )}
            </Card>
          );
        })}

        {edit && !isRest && (
          <View style={{ gap: 10 }}>
            <Btn title="Tambah gerakan" icon="add" variant="ghost" onPress={() => setPickerOpen(true)} />
            <Btn
              title="Jadikan hari istirahat (jalan kaki)"
              icon="walk"
              variant="ghost"
              onPress={() => updateMeta({ rest: true, stepGoal: day.stepGoal || 10000 })}
            />
          </View>
        )}
        {!edit && !isRest && day.exercises.length === 0 && <Muted>Belum ada gerakan. Tekan tombol edit untuk menambah.</Muted>}
      </Screen>

      {rest > 0 && (
        <View style={styles.restBar}>
          <Ionicons name="timer-outline" size={20} color={C.accentText} />
          <Text style={styles.restText}>Istirahat {fmt(rest)}</Text>
          <TouchableOpacity onPress={() => { clearInterval(timer.current); setRest(0); }}>
            <Text style={[styles.restText, { textDecorationLine: 'underline' }]}>Lewati</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Detail gerakan */}
      <Modal visible={!!detail} animationType="slide" onRequestClose={() => setDetail(null)}>
        {dEx && (
          <Screen title={dEx.name} subtitle={`${GROUPS[dEx.group]} · ${dEx.muscle}`} onBack={() => setDetail(null)}>
            {!imgFailed && (
              <TouchableOpacity onPress={() => setImgIdx((i) => (i + 1) % 2)} activeOpacity={0.9}>
                <Image
                  source={{ uri: `${IMAGE_BASE}${dEx.imageId}/${imgIdx}.jpg` }}
                  style={styles.image}
                  resizeMode="contain"
                  onError={() => setImgFailed(true)}
                />
                <Muted style={{ textAlign: 'center', marginBottom: 8 }}>Ketuk gambar untuk ganti posisi awal/akhir</Muted>
              </TouchableOpacity>
            )}
            <Section title="Cara melakukan" />
            {dEx.steps.map((s, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={styles.stepNum}><Text style={styles.stepNumText}>{i + 1}</Text></View>
                <Text style={styles.stepText}>{s}</Text>
              </View>
            ))}
            <Card style={{ marginTop: 8 }}>
              <Bold style={{ marginBottom: 4 }}>Tips</Bold>
              <Text style={{ color: C.sub, lineHeight: 20 }}>{dEx.tips}</Text>
            </Card>
          </Screen>
        )}
      </Modal>

      {/* Pilih gerakan */}
      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <Screen title="Tambah gerakan" onBack={() => setPickerOpen(false)}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }}>
            <Chip label="Semua" active={pickerGroup === 'semua'} onPress={() => setPickerGroup('semua')} />
            {Object.entries(GROUPS).map(([k, v]) => (
              <Chip key={k} label={v} active={pickerGroup === k} onPress={() => setPickerGroup(k)} />
            ))}
          </ScrollView>
          {pickerList.map(([id, ex]) => (
            <Card key={id} onPress={() => addExercise(id)} style={{ paddingVertical: 12 }}>
              <Bold>{ex.name}</Bold>
              <Muted>{GROUPS[ex.group]} · {ex.muscle}</Muted>
            </Card>
          ))}
        </Screen>
      </Modal>

      {/* Template jadwal */}
      <Modal visible={templateOpen} animationType="slide" onRequestClose={() => setTemplateOpen(false)}>
        <Screen title="Template jadwal" subtitle="Pilih pola latihan, lalu edit sesukamu" onBack={() => setTemplateOpen(false)}>
          {Object.entries(TEMPLATES).map(([key, t]) => (
            <Card key={key} onPress={() => applyTemplate(key)}>
              <Bold style={{ fontSize: 16 }}>{t.name}</Bold>
              <Muted style={{ marginTop: 4 }}>{t.desc}</Muted>
              <Muted style={{ marginTop: 6 }}>{t.days.map((d) => d[1]).join(' · ')}</Muted>
              {plan.template === key && <Text style={{ color: C.accent, marginTop: 6, fontWeight: '700' }}>Sedang dipakai</Text>}
            </Card>
          ))}
          <Muted style={{ marginTop: 4 }}>
            Mau jadwal yang disesuaikan dengan tujuan dan datamu? Buka tab Coach dan pilih "Buatkan jadwal latihan otomatis".
          </Muted>
        </Screen>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  exName: { color: C.text, fontSize: 17, fontWeight: '700', marginBottom: 2 },
  targetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12, marginBottom: 8 },
  target: { color: C.accent, fontSize: 22, fontWeight: '800' },
  logRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 12 },
  small: { backgroundColor: C.card2, color: C.text, borderRadius: R.sm, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: C.border, fontSize: 15 },
  hint: { color: C.sub, fontSize: 12, marginTop: 8 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepVal: { color: C.text, fontWeight: '700', minWidth: 52, textAlign: 'center' },
  repsEdit: { backgroundColor: C.card2, color: C.text, borderRadius: R.sm, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: C.border, width: 84, textAlign: 'center' },
  restBar: { position: 'absolute', left: 20, right: 20, bottom: 12, backgroundColor: C.accent, borderRadius: R.md, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between' },
  restText: { color: C.accentText, fontWeight: '800', fontSize: 15 },
  image: { width: '100%', height: 260, backgroundColor: C.card, borderRadius: R.lg, marginBottom: 8 },
  stepRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  stepNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: C.accentText, fontWeight: '800' },
  stepText: { color: C.text, flex: 1, lineHeight: 21 },
  stepBig: { color: C.text, fontSize: 40, fontWeight: '900', marginTop: 4, letterSpacing: -1 },
  stepUnit: { color: C.sub, fontSize: 15, fontWeight: '600', letterSpacing: 0 },
  tip: { color: C.sub, lineHeight: 20, marginBottom: 6 },
});
