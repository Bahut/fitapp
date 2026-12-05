import React, { useEffect, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { loadBody, saveBody } from '../storage';
import { navyBodyFat, movingAvg } from '../bodyFat';
import { C } from '../theme';
import { Screen, Card, Btn, Chip, Input, Stat, Section, Muted, Bold, Bar } from '../ui';

export default function BodyScreen({ onBack }) {
  const [entries, setEntries] = useState([]);
  const [sex, setSex] = useState('male');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [neck, setNeck] = useState('');
  const [waist, setWaist] = useState('');
  const [hip, setHip] = useState('');

  useEffect(() => {
    loadBody().then((data) => {
      setEntries(data);
      if (data[0]?.height) setHeight(String(data[0].height));
      if (data[0]?.sex) setSex(data[0].sex);
    });
  }, []);

  const addEntry = async () => {
    const w = parseFloat(weight);
    if (!w) return Alert.alert('Isi BB dulu', 'Minimal berat badan harus diisi.');
    const h = parseFloat(height), n = parseFloat(neck), ws = parseFloat(waist), hp = parseFloat(hip);
    const bodyFat = h && n && ws ? navyBodyFat({ sex, height: h, neck: n, waist: ws, hip: hp }) : null;
    const entry = {
      id: Date.now().toString(), date: new Date().toISOString(), weight: w,
      height: h || null, neck: n || null, waist: ws || null, hip: hp || null, sex, bodyFat,
    };
    const next = [entry, ...entries];
    setEntries(next);
    await saveBody(next);
    setWeight(''); setNeck(''); setWaist(''); setHip('');
  };

  const remove = (id) =>
    Alert.alert('Hapus entri ini?', '', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
          const next = entries.filter((e) => e.id !== id);
          setEntries(next);
          await saveBody(next);
        } },
    ]);

  const avg = movingAvg(entries);
  const first = entries[entries.length - 1];
  const latest = entries[0];
  const diff = first && latest ? Math.round((latest.weight - first.weight) * 10) / 10 : null;
  const series = entries.slice(0, 10).reverse();
  const min = Math.min(...series.map((e) => e.weight));
  const max = Math.max(...series.map((e) => e.weight));

  return (
    <Screen title="Tubuh" subtitle="Berat badan & body fat" onBack={onBack}>
      {latest && (
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat label="BB terakhir" value={latest.weight} unit="kg" />
            <Stat label="Rata-rata" value={avg} unit="kg" />
          </View>
          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            <Stat label="Perubahan" value={`${diff > 0 ? '+' : ''}${diff}`} unit="kg" />
            <Stat label="Body fat (est.)" value={latest.bodyFat != null ? latest.bodyFat : '-'} unit={latest.bodyFat != null ? '%' : ''} />
          </View>
          {series.length > 1 && (
            <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'flex-end', height: 70, gap: 4 }}>
              {series.map((e) => {
                const h = max === min ? 40 : 14 + ((e.weight - min) / (max - min)) * 52;
                return <View key={e.id} style={{ flex: 1, height: h, backgroundColor: C.accent, borderRadius: 4, opacity: 0.9 }} />;
              })}
            </View>
          )}
        </Card>
      )}

      <Card>
        <View style={{ flexDirection: 'row', marginBottom: 12 }}>
          <Chip label="Pria" active={sex === 'male'} onPress={() => setSex('male')} />
          <Chip label="Wanita" active={sex === 'female'} onPress={() => setSex('female')} />
        </View>
        <Input label="Berat badan (kg)" keyboardType="numeric" value={weight} onChangeText={setWeight} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input wrapStyle={{ flex: 1 }} label="Tinggi" placeholder="cm" keyboardType="numeric" value={height} onChangeText={setHeight} />
          <Input wrapStyle={{ flex: 1 }} label="Leher" placeholder="cm" keyboardType="numeric" value={neck} onChangeText={setNeck} />
          <Input wrapStyle={{ flex: 1 }} label="Pinggang" placeholder="cm" keyboardType="numeric" value={waist} onChangeText={setWaist} />
        </View>
        {sex === 'female' && <Input label="Pinggul (cm)" keyboardType="numeric" value={hip} onChangeText={setHip} />}
        <Muted style={{ marginBottom: 12 }}>
          Body fat opsional. Ukur pinggang sejajar pusar dan leher di bawah jakun, di waktu yang sama tiap kali. Hasilnya estimasi, lihat trennya saja.
        </Muted>
        <Btn title="Simpan" icon="save-outline" onPress={addEntry} />
      </Card>

      <Section title="Riwayat" />
      {entries.length === 0 && <Muted>Belum ada data.</Muted>}
      {entries.map((e) => (
        <Card key={e.id} onLongPress={() => remove(e.id)} style={{ paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Bold>{e.weight} kg{e.bodyFat != null ? `  ·  BF ${e.bodyFat}%` : ''}</Bold>
            <Muted>{new Date(e.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</Muted>
          </View>
        </Card>
      ))}
      {entries.length > 0 && <Muted style={{ textAlign: 'center' }}>Tahan lama item untuk menghapus</Muted>}
    </Screen>
  );
}
