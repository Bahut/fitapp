import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, RefreshControl, ScrollView } from 'react-native';
import { loadWorkouts, loadBody } from '../storage';
import { C, TOP } from '../theme';
import { Screen, Card, Stat, Section, Muted, Bold } from '../ui';

function startOfWeek(d = new Date()) {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Senin
  x.setHours(0, 0, 0, 0);
  return x;
}

const Delta = ({ now, before, unit = '', goodWhenUp = true }) => {
  if (now == null || before == null) return <Muted>vs minggu lalu: -</Muted>;
  const d = Math.round((now - before) * 10) / 10;
  const good = d === 0 ? null : goodWhenUp ? d > 0 : d < 0;
  const color = good == null ? C.sub : good ? C.ok : C.warn;
  return (
    <Text style={{ color, fontSize: 13, fontWeight: '600' }}>
      {d > 0 ? '▲ +' : d < 0 ? '▼ ' : '• '}{d}{unit} vs minggu lalu
    </Text>
  );
};

export default function WeeklyScreen({ refreshKey, onBack }) {
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const compute = useCallback(async () => {
    const [workouts, body] = await Promise.all([loadWorkouts(), loadBody()]);
    const thisWeek = startOfWeek();
    const lastWeek = new Date(thisWeek);
    lastWeek.setDate(lastWeek.getDate() - 7);
    const inRange = (list, from, to) =>
      list.filter((w) => {
        const t = new Date(w.date);
        return t >= from && (!to || t < to);
      });
    const cur = inRange(workouts, thisWeek);
    const prev = inRange(workouts, lastWeek, thisWeek);
    const days = (l) => new Set(l.map((w) => new Date(w.date).toDateString())).size;
    const volume = (l) => Math.round(l.reduce((s, w) => s + w.weight * w.reps, 0));
    const best = {};
    cur.forEach((w) => {
      if (!best[w.exercise] || w.weight > best[w.exercise].weight) best[w.exercise] = w;
    });
    const bc = inRange(body, thisWeek);
    const bp = inRange(body, lastWeek, thisWeek);
    const avg = (l) => (l.length ? Math.round((l.reduce((s, e) => s + e.weight, 0) / l.length) * 10) / 10 : null);
    setStats({
      sessions: days(cur), prevSessions: days(prev), sets: cur.length,
      volume: volume(cur), prevVolume: volume(prev),
      best: Object.values(best), weight: avg(bc), prevWeight: avg(bp),
    });
  }, []);

  useEffect(() => { compute(); }, [compute, refreshKey]);

  const onRefresh = async () => {
    setRefreshing(true);
    await compute();
    setRefreshing(false);
  };

  if (!stats) return <Screen title="Mingguan" onBack={onBack}><Muted>Memuat...</Muted></Screen>;

  return (
    <Screen title="Minggu Ini" subtitle="Ringkasan progres" onBack={onBack} scroll={false}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat label="Hari latihan" value={stats.sessions} />
            <Stat label="Total set" value={stats.sets} />
          </View>
          <View style={{ marginTop: 8 }}>
            <Delta now={stats.sessions} before={stats.prevSessions} />
          </View>
        </Card>
        <Card>
          <Stat label="Volume" value={stats.volume.toLocaleString('id-ID')} unit="kg" />
          <View style={{ marginTop: 6 }}>
            <Delta now={stats.volume} before={stats.prevVolume} unit=" kg" />
          </View>
        </Card>
        <Card>
          <Stat label="BB rata-rata" value={stats.weight != null ? stats.weight : '-'} unit={stats.weight != null ? 'kg' : ''} />
          <View style={{ marginTop: 6 }}>
            <Delta now={stats.weight} before={stats.prevWeight} unit=" kg" goodWhenUp={false} />
          </View>
        </Card>

        <Section title="Beban tertinggi" />
        {stats.best.length === 0 && <Muted>Belum ada latihan minggu ini.</Muted>}
        {stats.best.map((b) => (
          <Card key={b.exercise} style={{ paddingVertical: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Bold style={{ flex: 1 }}>{b.exercise}</Bold>
              <Text style={{ color: C.accent, fontWeight: '800' }}>{b.weight} kg × {b.reps}</Text>
            </View>
          </Card>
        ))}
        <Muted style={{ textAlign: 'center', marginTop: 8 }}>Tarik ke bawah untuk refresh</Muted>
      </ScrollView>
    </Screen>
  );
}
