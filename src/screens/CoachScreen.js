import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, StyleSheet, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { askCoach, generatePlan, getServerConfig } from '../api';
import { buildContext, libraryForServer } from '../context';
import { loadPlan, savePlan, loadProfile } from '../storage';
import { DAY_IDS, DAY_LABELS } from '../data/plans';
import { describeAction, applyAction } from '../planActions';
import { C, R, TOP } from '../theme';
import { Card, Btn, Muted, Bold } from '../ui';

const QUICK = [
  'Hari ini saya capek banget, sesi apa yang cocok?',
  'Lutut/bahu saya agak sakit, ganti gerakan hari ini',
  'Review latihan dan progres minggu ini',
  'Berapa target kalori dan protein saya?',
];

export default function CoachScreen({ onOpenSettings }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState(true);
  const scroller = useRef(null);

  useEffect(() => {
    getServerConfig().then((c) => setConfigured(c.configured));
  }, []);

  const scrollDown = () => setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 100);

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setLoading(true);
    scrollDown();
    try {
      const context = await buildContext();
      const { reply, action } = await askCoach(next, context, libraryForServer());
      let proposal = null;
      if (action) {
        const d = describeAction(await loadPlan(), action);
        if (d.ok) proposal = { action, text: d.text, state: 'pending' };
      }
      setMessages([...next, { role: 'assistant', content: reply, proposal }]);
    } catch (e) {
      setMessages([...next, { role: 'assistant', content: e.message, error: true }]);
    } finally {
      setLoading(false);
      scrollDown();
    }
  };

  const resolveProposal = async (idx, apply) => {
    try {
      if (apply) {
        const plan = await loadPlan();
        await savePlan(applyAction(plan, messages[idx].proposal.action));
      }
      setMessages((ms) =>
        ms.map((m, i) => (i === idx ? { ...m, proposal: { ...m.proposal, state: apply ? 'applied' : 'skipped' } } : m))
      );
    } catch (e) {
      Alert.alert('Gagal menerapkan', e.message);
    }
  };

  const makePlan = () => {
    Alert.alert('Buat jadwal baru?', 'AI menyusun jadwal dari profil dan datamu. Jadwal yang sekarang akan diganti.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Buat',
        onPress: async () => {
          setLoading(true);
          try {
            const [profile, context, current] = await Promise.all([loadProfile(), buildContext(), loadPlan()]);
            const restDays = profile.restDays || [];
            const result = await generatePlan({
              context, library: libraryForServer(), daysPerWeek: 7 - restDays.length, restDays,
              goal: profile.goal, level: profile.level, notes: profile.notes,
            });
            const old = {};
            current.days.forEach((d) => d.exercises.forEach((e) => { if (e.weight) old[e.exerciseId] = e.weight; }));
            // susun 7 hari: hari latihan dari AI, sisanya istirahat aktif (jalan kaki)
            const byId = {};
            result.days.forEach((d) => { byId[d.id] = d; });
            const days = DAY_IDS.map((id) => {
              const d = byId[id];
              if (!d || restDays.includes(id)) {
                return { id, label: DAY_LABELS[id], title: 'Istirahat aktif', rest: true, stepGoal: profile.stepGoal || 10000, exercises: [] };
              }
              return {
                ...d,
                exercises: d.exercises.map((e) => ({ ...e, weight: e.weight || old[e.exerciseId] || 0 })),
              };
            });
            await savePlan({ template: 'ai', days });
            setMessages((m) => [...m, { role: 'assistant', content: `Jadwal baru sudah disimpan, cek tab Jadwal.\n\n${result.summary}` }]);
          } catch (e) {
            setMessages((m) => [...m, { role: 'assistant', content: e.message, error: true }]);
          } finally {
            setLoading(false);
            scrollDown();
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.title}>Coach</Text>
        <Text style={{ color: C.sub }}>Pelatih AI yang membaca datamu</Text>
      </View>

      <ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingTop: 8 }} keyboardShouldPersistTaps="handled">
        {!configured && (
          <Card style={{ borderColor: C.warn }}>
            <Bold style={{ color: C.warn }}>Server belum diatur</Bold>
            <Muted style={{ marginVertical: 6 }}>
              Coach dan fitur foto makanan butuh server di laptop. Atur alamat server di Lainnya, lalu Profil, lalu Koneksi server.
            </Muted>
            {onOpenSettings && <Btn small title="Buka pengaturan" onPress={onOpenSettings} />}
          </Card>
        )}

        {messages.length === 0 && (
          <View>
            <Muted style={{ marginBottom: 10 }}>Coba tanya:</Muted>
            {QUICK.map((q) => (
              <Card key={q} onPress={() => send(q)} style={{ paddingVertical: 12 }}>
                <Text style={{ color: C.text }}>{q}</Text>
              </Card>
            ))}
            <Btn title="Buatkan jadwal latihan otomatis" icon="sparkles" onPress={makePlan} style={{ marginTop: 6 }} />
            <Muted style={{ marginTop: 8 }}>Isi tujuan dan hari latihan di Profil dulu supaya hasilnya pas.</Muted>
          </View>
        )}

        {messages.map((m, i) => (
          <View key={i}>
            <View style={[styles.bubble, m.role === 'user' ? styles.user : styles.bot, m.error && { borderColor: C.danger, borderWidth: 1 }]}>
              <Text style={{ color: m.role === 'user' ? C.accentText : m.error ? C.danger : C.text, lineHeight: 21 }}>{m.content}</Text>
            </View>
            {m.proposal && (
              <Card style={{ borderColor: C.accent, maxWidth: '92%' }}>
                <Muted style={{ color: C.accent, fontWeight: '700', marginBottom: 4 }}>USULAN PERUBAHAN JADWAL</Muted>
                <Bold style={{ marginBottom: 10, lineHeight: 21 }}>{m.proposal.text}</Bold>
                {m.proposal.state === 'pending' ? (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Btn style={{ flex: 1 }} small icon="checkmark" title="Terapkan" onPress={() => resolveProposal(i, true)} />
                    <Btn style={{ flex: 1 }} small variant="ghost" title="Abaikan" onPress={() => resolveProposal(i, false)} />
                  </View>
                ) : (
                  <Text style={{ color: m.proposal.state === 'applied' ? C.ok : C.sub, fontWeight: '700' }}>
                    {m.proposal.state === 'applied' ? '✓ Diterapkan. Cek tab Jadwal.' : 'Diabaikan'}
                  </Text>
                )}
              </Card>
            )}
          </View>
        ))}
        {loading && <ActivityIndicator color={C.accent} style={{ marginTop: 8 }} />}
      </ScrollView>

      {messages.length > 0 && (
        <TouchableOpacity onPress={makePlan} style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <Text style={{ color: C.accent, fontWeight: '600' }}>Buatkan jadwal latihan otomatis</Text>
        </TouchableOpacity>
      )}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Tanya coach..."
          placeholderTextColor={C.sub}
          value={input}
          onChangeText={setInput}
          multiline
        />
        <TouchableOpacity style={styles.send} onPress={() => send()} disabled={loading}>
          <Ionicons name="arrow-up" size={22} color={C.accentText} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: TOP, paddingHorizontal: 20, paddingBottom: 12 },
  title: { color: C.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  bubble: { padding: 12, borderRadius: R.lg, marginBottom: 10, maxWidth: '88%' },
  user: { backgroundColor: C.accent, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bot: { backgroundColor: C.card, alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: C.border },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', padding: 12, paddingBottom: 14, borderTopWidth: 1, borderTopColor: C.border },
  input: { flex: 1, backgroundColor: C.card2, color: C.text, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, maxHeight: 110, fontSize: 16, borderWidth: 1, borderColor: C.border },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
});
