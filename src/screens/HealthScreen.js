import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Alert } from 'react-native';
import { loadActivities, saveActivities, loadSteps, saveSteps } from '../storage';
import { C } from '../theme';
import { Screen, Card, Btn, Section, Muted, Bold, Bar } from '../ui';

// Library ini butuh development build (tidak jalan di Expo Go).
// Di-require dalam try/catch supaya app tetap jalan di Expo Go.
let HC = null;
try {
  HC = require('react-native-health-connect');
} catch (e) {
  HC = null;
}

const PERMISSIONS = [
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'Distance' },
  { accessType: 'read', recordType: 'ExerciseSession' },
  { accessType: 'read', recordType: 'HeartRate' },
];
const TYPE_NAMES = { 56: 'Lari', 57: 'Lari', 79: 'Jalan', 8: 'Sepeda', 9: 'Sepeda' };

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const range = (from, to) => ({
  timeRangeFilter: { operator: 'between', startTime: new Date(from).toISOString(), endTime: new Date(to).toISOString() },
});

async function stepsBetween(from, to) {
  const res = await HC.aggregateRecord({ recordType: 'Steps', ...range(from, to) });
  return Math.round(res?.COUNT_TOTAL ?? 0);
}
async function distanceBetween(from, to) {
  const res = await HC.aggregateRecord({ recordType: 'Distance', ...range(from, to) });
  return res?.DISTANCE?.inMeters ?? 0;
}

export default function HealthScreen({ onBack }) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [week, setWeek] = useState([]);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    loadSteps().then((saved) => {
      const keys = Object.keys(saved).sort().slice(-7);
      setWeek(keys.map((k) => ({ key: k, steps: saved[k] })));
    });
  }, []);

  if (!HC) {
    return (
      <Screen title="Garmin" subtitle="Langkah & olahraga dari jam" onBack={onBack}>
        <Card>
          <Bold>Butuh development build</Bold>
          <Muted style={{ marginTop: 6 }}>
            Fitur ini membaca data dari Health Connect, dan itu tidak bisa jalan di Expo Go. Ikuti bagian "Sambungkan Garmin" di README untuk membuat development build.
          </Muted>
        </Card>
      </Screen>
    );
  }

  const sync = async () => {
    setLoading(true);
    setMessage('');
    try {
      const sdk = await HC.getSdkStatus();
      if (sdk !== HC.SdkAvailabilityStatus.SDK_AVAILABLE) {
        setMessage('Health Connect belum tersedia atau perlu diperbarui di HP ini. Instal/perbarui lewat Play Store.');
        return;
      }
      await HC.initialize();
      const granted = await HC.requestPermission(PERMISSIONS);
      if (!granted || granted.length === 0) {
        setMessage('Izin tidak diberikan. Coba lagi dan izinkan semua data.');
        return;
      }
      const now = new Date();
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const s = startOfDay(new Date(now.getTime() - i * 86400000));
        const e = i === 0 ? now : new Date(s.getTime() + 86400000);
        days.push({ key: dayKey(s), steps: await stepsBetween(s, e) });
      }
      const saved = await loadSteps();
      days.forEach((d) => { saved[d.key] = d.steps; });
      await saveSteps(saved);
      setWeek(days);

      const res = await HC.readRecords('ExerciseSession', range(now.getTime() - 14 * 86400000, now));
      const list = (res?.records || [])
        .map((r) => ({ id: `hc_${r.startTime}`, start: r.startTime, end: r.endTime, type: TYPE_NAMES[r.exerciseType] || 'Lainnya', title: r.title || '' }))
        .sort((a, b) => new Date(b.start) - new Date(a.start));
      setSessions(list);
      setMessage('Sinkron selesai. Pastikan jam sudah sync ke app Garmin Connect dulu.');
    } catch (e) {
      setMessage(`Gagal: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const importSession = async (s) => {
    try {
      const existing = await loadActivities();
      if (existing.some((a) => a.id === s.id)) return Alert.alert('Sudah diimpor');
      const dist = await distanceBetween(s.start, s.end);
      const entry = {
        id: s.id, date: s.start, type: s.type, distance: dist,
        duration: (new Date(s.end) - new Date(s.start)) / 1000, route: [], source: 'garmin',
      };
      await saveActivities([entry, ...existing].sort((a, b) => new Date(b.date) - new Date(a.date)));
      Alert.alert('Diimpor', `${s.type} ${(dist / 1000).toFixed(2)} km masuk ke tab Aktivitas.`);
    } catch (e) {
      Alert.alert('Gagal impor', e.message);
    }
  };

  const today = week.find((d) => d.key === dayKey(new Date()));
  const max = Math.max(1, ...week.map((d) => d.steps));

  return (
    <Screen title="Garmin" subtitle="Langkah & olahraga dari jam" onBack={onBack}>
      <Btn title={loading ? 'Sinkronisasi...' : 'Sinkron dari Garmin'} icon="sync" onPress={sync} disabled={loading} />
      {loading && <ActivityIndicator color={C.accent} style={{ marginTop: 10 }} />}
      {!!message && <Muted style={{ marginTop: 10 }}>{message}</Muted>}

      {today && (
        <Card style={{ alignItems: 'center', marginTop: 14 }}>
          <Text style={{ color: C.accent, fontSize: 56, fontWeight: '900' }}>{today.steps.toLocaleString('id-ID')}</Text>
          <Muted>langkah hari ini</Muted>
        </Card>
      )}

      {week.length > 0 && (
        <Card>
          <Bold style={{ marginBottom: 6 }}>7 hari terakhir</Bold>
          {week.map((d) => (
            <View key={d.key} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 10 }}>
              <Muted style={{ width: 44 }}>{d.key.slice(5)}</Muted>
              <View style={{ flex: 1 }}><Bar value={d.steps} max={max} /></View>
              <Text style={{ color: C.text, width: 62, textAlign: 'right', fontWeight: '600' }}>{d.steps.toLocaleString('id-ID')}</Text>
            </View>
          ))}
        </Card>
      )}

      {sessions.length > 0 && <Section title="Olahraga dari jam (14 hari)" />}
      {sessions.map((s) => (
        <Card key={s.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
          <View style={{ flex: 1 }}>
            <Bold>{s.type}{s.title ? ` · ${s.title}` : ''}</Bold>
            <Muted>
              {new Date(s.start).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} · {Math.round((new Date(s.end) - new Date(s.start)) / 60000)} menit
            </Muted>
          </View>
          <Btn small title="Impor" onPress={() => importSession(s)} />
        </Card>
      ))}
    </Screen>
  );
}
