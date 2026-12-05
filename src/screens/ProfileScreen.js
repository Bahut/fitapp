import React, { useEffect, useState } from 'react';
import { View, Alert, ActivityIndicator, Text } from 'react-native';
import { loadProfile, saveProfile, loadSettings, saveSettings } from '../storage';
import { testConnection, getServerConfig } from '../api';
import { DAY_IDS, DAY_LABELS } from '../data/plans';
import { C } from '../theme';
import { Screen, Card, Btn, Chip, Input, Section, Muted, Bold } from '../ui';

const LEVELS = ['pemula', 'menengah', 'mahir'];

export default function ProfileScreen({ onBack }) {
  const [p, setP] = useState(null);
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null); // { ok, text }

  useEffect(() => {
    loadProfile().then(setP);
    getServerConfig().then((c) => {
      setUrl(c.configured ? c.url : '');
      setToken(c.token);
    });
  }, []);

  if (!p) return <Screen title="Profil" onBack={onBack}><Muted>Memuat...</Muted></Screen>;

  const saveAll = async () => {
    const cal = parseInt(p.calorieTarget, 10);
    const steps = parseInt(p.stepGoal, 10);
    const trainDays = 7 - (p.restDays || []).length;
    if (!cal || cal < 1000 || cal > 6000) return Alert.alert('Target kalori tidak masuk akal', 'Isi antara 1000 dan 6000.');
    if (!steps || steps < 1000 || steps > 50000) return Alert.alert('Target langkah', 'Isi antara 1.000 dan 50.000.');
    if (trainDays < 2) return Alert.alert('Hari latihan terlalu sedikit', 'Sisakan minimal 2 hari latihan.');
    await saveProfile({ ...p, calorieTarget: cal, stepGoal: steps, daysPerWeek: trainDays });
    Alert.alert('Profil tersimpan');
  };

  const saveServer = async () => {
    await saveSettings({ serverUrl: url.trim(), appToken: token.trim() });
  };

  const test = async () => {
    setTesting(true);
    setResult(null);
    try {
      let u = url.trim().replace(/\/+$/, '');
      const isIp = /^(https?:\/\/)?\d+\.\d+\.\d+\.\d+/.test(u);
      // alamat IP (laptop sendiri) pakai http + port 3000; alamat nama (cloud) pakai https
      if (u && !/^https?:\/\//.test(u)) u = `${isIp ? 'http' : 'https'}://${u}`;
      if (u && isIp && !/:\d+$/.test(u)) u = `${u}:3000`;
      setUrl(u);
      await testConnection(u, token);
      await saveSettings({ serverUrl: u, appToken: token.trim() });
      setResult({ ok: true, text: 'Terhubung. Server hidup, API key terisi, token cocok. Pengaturan disimpan.' });
    } catch (e) {
      setResult({ ok: false, text: e.message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Screen title="Profil" subtitle="Tujuan, target, dan koneksi server" onBack={onBack}>
      <Card>
        <Input label="Tujuan" placeholder="mis. turun BB 5 kg sambil jaga otot" value={p.goal} onChangeText={(t) => setP({ ...p, goal: t })} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input wrapStyle={{ flex: 1 }} label="Target kalori" keyboardType="numeric" value={String(p.calorieTarget)} onChangeText={(t) => setP({ ...p, calorieTarget: t })} />
          <Input wrapStyle={{ flex: 1 }} label="Target langkah" keyboardType="numeric" value={String(p.stepGoal)} onChangeText={(t) => setP({ ...p, stepGoal: t })} />
        </View>
        <Muted style={{ marginBottom: 6 }}>HARI ISTIRAHAT (DIISI JALAN KAKI)</Muted>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
          {DAY_IDS.map((id) => {
            const on = (p.restDays || []).includes(id);
            return (
              <Chip
                key={id}
                label={DAY_LABELS[id].slice(0, 3)}
                active={on}
                onPress={() =>
                  setP({ ...p, restDays: on ? p.restDays.filter((x) => x !== id) : [...(p.restDays || []), id] })
                }
              />
            );
          })}
        </View>
        <Muted style={{ marginBottom: 14 }}>
          {7 - (p.restDays || []).length} hari latihan per minggu. Dipakai saat Coach membuatkan jadwal otomatis.
        </Muted>
        <Muted style={{ marginBottom: 6 }}>LEVEL</Muted>
        <View style={{ flexDirection: 'row', marginBottom: 14 }}>
          {LEVELS.map((l) => <Chip key={l} label={l} active={p.level === l} onPress={() => setP({ ...p, level: l })} />)}
        </View>
        <Input label="Catatan (cedera, alat yang ada)" multiline placeholder="mis. lutut kiri sering sakit, gym hanya punya dumbbell" value={p.notes} onChangeText={(t) => setP({ ...p, notes: t })} />
        <Btn title="Simpan profil" icon="save-outline" onPress={saveAll} />
        <Muted style={{ marginTop: 8 }}>Belum tahu target kalori? Tanya di tab Coach.</Muted>
      </Card>

      <Section title="Koneksi server" />
      <Card>
        <Muted style={{ marginBottom: 12 }}>
          Dibutuhkan untuk fitur Makan dan Coach. Jalankan start-server.bat di laptop, lalu isi alamat yang tampil di jendelanya (contoh 192.168.1.23:3000) dan APP_TOKEN dari server\.env.
        </Muted>
        <Input label="Alamat server" placeholder="http://192.168.1.23:3000" autoCapitalize="none" autoCorrect={false} keyboardType="url" value={url} onChangeText={setUrl} onEndEditing={saveServer} />
        <Input label="Token (APP_TOKEN)" placeholder="sama dengan di server\.env" autoCapitalize="none" autoCorrect={false} value={token} onChangeText={setToken} onEndEditing={saveServer} />
        <Btn title={testing ? 'Menguji...' : 'Tes koneksi'} icon="pulse" onPress={test} disabled={testing} />
        {testing && <ActivityIndicator color={C.accent} style={{ marginTop: 10 }} />}
        {result && (
          <View style={{ marginTop: 12 }}>
            <Text style={{ color: result.ok ? C.ok : C.danger, lineHeight: 20 }}>
              {result.ok ? '✓ ' : '✗ '}{result.text}
            </Text>
          </View>
        )}
      </Card>
    </Screen>
  );
}
