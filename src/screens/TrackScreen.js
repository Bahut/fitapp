import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import * as Location from 'expo-location';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { loadActivities, saveActivities } from '../storage';
import { C } from '../theme';
import { Screen, Card, Btn, Chip, Stat, Section, Muted, Bold } from '../ui';

const TYPES = ['Lari', 'Sepeda', 'Jalan'];

function haversine(a, b) {
  const R = 6371000;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtTime = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  const mm = String(m).padStart(2, '0'), ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};
const fmtPace = (distM, sec) => {
  if (distM < 50) return '-';
  const p = sec / 60 / (distM / 1000);
  const m = Math.floor(p), s = Math.round((p - m) * 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export default function TrackScreen() {
  const [type, setType] = useState('Lari');
  const [running, setRunning] = useState(false);
  const [distance, setDistance] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [activities, setActivities] = useState([]);

  const watcher = useRef(null);
  const timer = useRef(null);
  const startedAt = useRef(0);
  const route = useRef([]);
  const distRef = useRef(0);

  useEffect(() => {
    loadActivities().then(setActivities);
    return () => stopWatching();
  }, []);

  const stopWatching = () => {
    watcher.current?.remove();
    watcher.current = null;
    clearInterval(timer.current);
    timer.current = null;
    deactivateKeepAwake('track');
  };

  const start = async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return Alert.alert('Izin lokasi ditolak', 'Aktifkan izin lokasi untuk app ini di pengaturan HP.');
    route.current = [];
    distRef.current = 0;
    setDistance(0);
    setElapsed(0);
    startedAt.current = Date.now();
    activateKeepAwakeAsync('track');
    timer.current = setInterval(() => setElapsed((Date.now() - startedAt.current) / 1000), 1000);
    watcher.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 5 },
      (loc) => {
        const p = loc.coords;
        if (p.accuracy && p.accuracy > 30) return;
        const pt = { latitude: p.latitude, longitude: p.longitude, t: loc.timestamp };
        const last = route.current[route.current.length - 1];
        if (last) {
          const d = haversine(last, pt);
          if (d < 3) return;
          distRef.current += d;
          setDistance(distRef.current);
        }
        route.current.push(pt);
      }
    );
    setRunning(true);
  };

  const stop = async () => {
    const duration = (Date.now() - startedAt.current) / 1000;
    stopWatching();
    setRunning(false);
    if (distRef.current < 20) return Alert.alert('Terlalu pendek', 'Aktivitas tidak disimpan (kurang dari 20 meter).');
    const step = Math.max(1, Math.ceil(route.current.length / 200));
    const entry = {
      id: Date.now().toString(), date: new Date().toISOString(), type,
      distance: distRef.current, duration, route: route.current.filter((_, i) => i % step === 0),
    };
    const next = [entry, ...activities];
    setActivities(next);
    await saveActivities(next);
  };

  const remove = (id) =>
    Alert.alert('Hapus aktivitas ini?', '', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
          const next = activities.filter((a) => a.id !== id);
          setActivities(next);
          await saveActivities(next);
        } },
    ]);

  const weekStart = (() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    d.setHours(0, 0, 0, 0);
    return d;
  })();
  const weekKm = activities.filter((a) => new Date(a.date) >= weekStart).reduce((s, a) => s + a.distance, 0) / 1000;

  return (
    <Screen title="Aktivitas" subtitle="Rekam lari, sepeda, dan jalan dengan GPS">
      {!running && (
        <View style={{ flexDirection: 'row', marginBottom: 12 }}>
          {TYPES.map((t) => <Chip key={t} label={t} active={type === t} onPress={() => setType(t)} />)}
        </View>
      )}

      <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
        <Text style={styles.bigNum}>{(distance / 1000).toFixed(2)}</Text>
        <Muted>kilometer</Muted>
        <View style={{ flexDirection: 'row', marginTop: 22, width: '100%' }}>
          <Stat label="Waktu" value={fmtTime(elapsed)} />
          <Stat label="Pace /km" value={fmtPace(distance, elapsed)} />
        </View>
      </Card>

      <Btn
        title={running ? 'Selesai' : `Mulai ${type}`}
        icon={running ? 'stop' : 'play'}
        variant={running ? 'danger' : 'primary'}
        onPress={running ? stop : start}
        style={{ paddingVertical: 16 }}
      />
      <Muted style={{ marginTop: 8 }}>
        Biarkan layar menyala dan app terbuka selama merekam. Tracking di latar belakang butuh build khusus.
      </Muted>

      <Section title="Aktivitas" right={<Muted>Minggu ini: {weekKm.toFixed(1)} km</Muted>} />
      {activities.length === 0 && <Muted>Belum ada aktivitas.</Muted>}
      {activities.map((a) => (
        <Card key={a.id} onLongPress={() => remove(a.id)} style={{ paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Bold>{a.type}{a.source === 'garmin' ? ' · Garmin' : ''}</Bold>
            <Text style={{ color: C.accent, fontWeight: '800' }}>{(a.distance / 1000).toFixed(2)} km</Text>
          </View>
          <Muted style={{ marginTop: 2 }}>
            {fmtTime(a.duration)} · {fmtPace(a.distance, a.duration)} /km · {new Date(a.date).toLocaleDateString('id-ID')}
          </Muted>
        </Card>
      ))}
      {activities.length > 0 && <Muted style={{ textAlign: 'center' }}>Tahan lama item untuk menghapus</Muted>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bigNum: { color: C.accent, fontSize: 72, fontWeight: '900', letterSpacing: -2 },
});
