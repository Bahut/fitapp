import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { loadWorkouts, saveWorkouts } from '../storage';
import { EXERCISES } from '../data/exercises';
import { C } from '../theme';
import { Screen, Card, Btn, Chip, Input, Muted, Bold, Section } from '../ui';

const dateLabel = (d) =>
  new Date(d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });

export default function WorkoutLogScreen({ onBack }) {
  const [workouts, setWorkouts] = useState([]);
  const [exercise, setExercise] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');

  useEffect(() => {
    loadWorkouts().then(setWorkouts);
  }, []);

  // 6 latihan terbaru jadi chip cepat
  const recent = [...new Set(workouts.map((w) => w.exercise))].slice(0, 6);
  const suggestions = recent.length ? recent : Object.values(EXERCISES).slice(0, 6).map((e) => e.name);

  const addSet = async () => {
    if (!exercise.trim() || !weight || !reps) {
      return Alert.alert('Lengkapi dulu', 'Isi nama latihan, beban, dan reps.');
    }
    const entry = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      exercise: exercise.trim(),
      weight: parseFloat(weight),
      reps: parseInt(reps, 10),
    };
    const next = [entry, ...workouts];
    setWorkouts(next);
    await saveWorkouts(next);
    setReps('');
  };

  const remove = (id) =>
    Alert.alert('Hapus set ini?', '', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const next = workouts.filter((w) => w.id !== id);
          setWorkouts(next);
          await saveWorkouts(next);
        },
      },
    ]);

  // kelompokkan per hari
  const groups = [];
  workouts.forEach((w) => {
    const key = new Date(w.date).toDateString();
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push((g = { key, date: w.date, items: [] }));
    g.items.push(w);
  });

  return (
    <Screen title="Log Latihan" subtitle="Catat set manual" onBack={onBack}>
      <Card>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }}>
          {suggestions.map((n) => (
            <Chip key={n} label={n} active={exercise === n} onPress={() => setExercise(n)} />
          ))}
        </ScrollView>
        <Input label="Latihan" placeholder="mis. Bench Press" value={exercise} onChangeText={setExercise} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input wrapStyle={{ flex: 1 }} label="Beban (kg)" keyboardType="numeric" value={weight} onChangeText={setWeight} />
          <Input wrapStyle={{ flex: 1 }} label="Reps" keyboardType="numeric" value={reps} onChangeText={setReps} />
        </View>
        <Btn title="Tambah set" icon="add" onPress={addSet} />
      </Card>

      {groups.length === 0 && <Muted>Belum ada data.</Muted>}
      {groups.map((g) => (
        <View key={g.key}>
          <Section title={dateLabel(g.date)} right={<Muted>{g.items.length} set</Muted>} />
          {g.items.map((w) => (
            <Card key={w.id} onLongPress={() => remove(w.id)} style={{ paddingVertical: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Bold style={{ flex: 1 }}>{w.exercise}</Bold>
                <Text style={{ color: C.accent, fontWeight: '800' }}>{w.weight} kg × {w.reps}</Text>
              </View>
            </Card>
          ))}
        </View>
      ))}
      {workouts.length > 0 && <Muted style={{ textAlign: 'center', marginTop: 8 }}>Tahan lama item untuk menghapus</Muted>}
    </Screen>
  );
}
