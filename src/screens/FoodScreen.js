import React, { useEffect, useState } from 'react';
import { View, Text, Image, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { analyzeFood } from '../api';
import { loadFood, saveFood, loadProfile } from '../storage';
import { C, R } from '../theme';
import { Screen, Card, Btn, Input, Section, Muted, Bold, Bar } from '../ui';

const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();
const r = (n) => Math.round(n || 0);

export default function FoodScreen() {
  const [foods, setFoods] = useState([]);
  const [profile, setProfile] = useState(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    loadFood().then(setFoods);
    loadProfile().then(setProfile);
  }, []);

  const pick = async (kind) => {
    try {
      const opts = { base64: true, quality: 0.4, mediaTypes: ['images'] };
      let result;
      if (kind === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return Alert.alert('Izin kamera ditolak', 'Aktifkan izin kamera di pengaturan HP.');
        result = await ImagePicker.launchCameraAsync(opts);
      } else {
        result = await ImagePicker.launchImageLibraryAsync(opts);
      }
      if (result.canceled) return;
      const asset = result.assets[0];
      setLoading(true);
      setDraft(null);
      // perkecil foto dulu: lebih cepat, hemat kuota dan biaya AI
      let b64 = asset.base64;
      let mime = asset.mimeType || 'image/jpeg';
      try {
        const small = await ImageManipulator.manipulateAsync(
          asset.uri,
          [{ resize: { width: 900 } }],
          { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );
        if (small.base64) {
          b64 = small.base64;
          mime = 'image/jpeg';
        }
      } catch (e) {
        // pakai foto asli kalau gagal diperkecil
      }
      const data = await analyzeFood(b64, mime, note);
      setDraft({ ...data, uri: asset.uri, calories: String(data.calories) });
    } catch (e) {
      Alert.alert('Gagal menganalisis', e.message);
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    const cal = parseFloat(draft.calories);
    if (!isFinite(cal)) return Alert.alert('Kalori tidak valid');
    const entry = {
      id: Date.now().toString(), date: new Date().toISOString(), name: draft.name,
      calories: cal, protein: draft.protein, carbs: draft.carbs, sugar: draft.sugar || 0, fat: draft.fat, uri: draft.uri,
    };
    const next = [entry, ...foods];
    setFoods(next);
    await saveFood(next);
    setDraft(null);
    setNote('');
  };

  const remove = (id) =>
    Alert.alert('Hapus makanan ini?', '', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
          const next = foods.filter((f) => f.id !== id);
          setFoods(next);
          await saveFood(next);
        } },
    ]);

  const today = foods.filter((f) => isToday(f.date));
  const sum = (k) => today.reduce((s, f) => s + (f[k] || 0), 0);
  const target = profile?.calorieTarget || 2000;
  const eaten = sum('calories');
  const left = target - eaten;

  return (
    <Screen title="Makanan" subtitle="Foto makananmu, AI hitung kalorinya">
      <Card>
        <Muted>HARI INI</Muted>
        <Text style={styles.big}>
          {r(eaten)} <Text style={styles.bigUnit}>/ {target} kkal</Text>
        </Text>
        <View style={{ marginVertical: 10 }}>
          <Bar value={eaten} max={target} color={eaten > target ? C.danger : C.accent} height={10} />
        </View>
        <Text style={{ color: left >= 0 ? C.ok : C.danger, fontWeight: '700' }}>
          {left >= 0 ? `Sisa ${r(left)} kkal` : `Lebih ${r(-left)} kkal`}
        </Text>
        <View style={styles.macros}>
          <Macro label="Protein" value={r(sum('protein'))} />
          <Macro label="Karbo" value={r(sum('carbs'))} />
          <Macro label="Gula" value={r(sum('sugar'))} />
          <Macro label="Lemak" value={r(sum('fat'))} />
        </View>
      </Card>

      <Input label="Catatan (opsional)" placeholder="mis. nasi setengah porsi, tanpa gula" value={note} onChangeText={setNote} />
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <Btn style={{ flex: 1 }} title="Foto" icon="camera" onPress={() => pick('camera')} disabled={loading} />
        <Btn style={{ flex: 1 }} title="Galeri" icon="images" variant="ghost" onPress={() => pick('gallery')} disabled={loading} />
      </View>

      {loading && (
        <Card style={{ alignItems: 'center' }}>
          <ActivityIndicator color={C.accent} />
          <Muted style={{ marginTop: 8 }}>AI sedang menganalisis foto...</Muted>
        </Card>
      )}

      {draft && (
        <Card>
          {draft.uri && <Image source={{ uri: draft.uri }} style={styles.photo} />}
          <Text style={styles.foodName}>{draft.name}</Text>
          {draft.items.map((i, idx) => (
            <Muted key={idx} style={{ marginTop: 3 }}>• {i.name}: ~{r(i.grams)} g, {r(i.kcal)} kkal</Muted>
          ))}
          <View style={styles.macros}>
            <Macro label="Protein" value={r(draft.protein)} />
            <Macro label="Karbo" value={r(draft.carbs)} />
            <Macro label="Gula" value={r(draft.sugar)} />
            <Macro label="Lemak" value={r(draft.fat)} />
          </View>
          <Muted style={{ marginBottom: 12 }}>Keyakinan AI: {draft.confidence}{draft.note ? ` · ${draft.note}` : ''}</Muted>
          <Input label="Total kalori (boleh dikoreksi)" keyboardType="numeric" value={draft.calories} onChangeText={(t) => setDraft({ ...draft, calories: t })} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn style={{ flex: 1 }} title="Simpan" icon="checkmark" onPress={save} />
            <Btn style={{ flex: 1 }} title="Batal" variant="ghost" onPress={() => setDraft(null)} />
          </View>
          <Muted style={{ marginTop: 10 }}>Estimasi dari foto bisa meleset 20-30%. Koreksi kalau kamu tahu angka sebenarnya.</Muted>
        </Card>
      )}

      <Section title="Tercatat hari ini" />
      {today.length === 0 && <Muted>Belum ada makanan tercatat.</Muted>}
      {today.map((f) => (
        <Card key={f.id} onLongPress={() => remove(f.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
          {f.uri ? <Image source={{ uri: f.uri }} style={styles.thumb} /> : null}
          <View style={{ flex: 1 }}>
            <Bold>{f.name}</Bold>
            <Muted>{new Date(f.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}{f.sugar ? ` · gula ${r(f.sugar)} g` : ''}</Muted>
          </View>
          <Text style={{ color: C.accent, fontWeight: '800' }}>{r(f.calories)} kkal</Text>
        </Card>
      ))}
      {today.length > 0 && <Muted style={{ textAlign: 'center' }}>Tahan lama item untuk menghapus</Muted>}
    </Screen>
  );
}

const Macro = ({ label, value }) => (
  <View style={{ flex: 1 }}>
    <Text style={{ color: C.text, fontWeight: '800', fontSize: 18 }}>{value} g</Text>
    <Muted>{label}</Muted>
  </View>
);

const styles = StyleSheet.create({
  big: { color: C.text, fontSize: 36, fontWeight: '800', marginTop: 4 },
  bigUnit: { color: C.sub, fontSize: 16, fontWeight: '600' },
  macros: { flexDirection: 'row', marginVertical: 12 },
  photo: { width: '100%', height: 190, borderRadius: R.md, marginBottom: 12 },
  foodName: { color: C.text, fontSize: 20, fontWeight: '800', marginBottom: 6 },
  thumb: { width: 52, height: 52, borderRadius: R.sm },
});
