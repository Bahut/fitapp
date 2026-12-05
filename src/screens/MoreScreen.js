import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { Screen, Card, Muted, Bold } from '../ui';

const ITEMS = [
  { key: 'weekly', icon: 'stats-chart', title: 'Ringkasan mingguan', desc: 'Progres latihan dan BB minggu ini' },
  { key: 'body', icon: 'body', title: 'Tubuh', desc: 'Berat badan dan estimasi body fat' },
  { key: 'log', icon: 'create', title: 'Log latihan', desc: 'Catat set secara manual' },
  { key: 'garmin', icon: 'watch', title: 'Garmin', desc: 'Langkah dan olahraga dari jam' },
  { key: 'profile', icon: 'person', title: 'Profil & server', desc: 'Tujuan, target kalori, koneksi AI' },
];

export default function MoreScreen({ onOpen }) {
  return (
    <Screen title="Lainnya">
      {ITEMS.map((i) => (
        <Card key={i.key} onPress={() => onOpen(i.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={i.icon} size={20} color={C.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Bold style={{ fontSize: 16 }}>{i.title}</Bold>
            <Muted>{i.desc}</Muted>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.sub} />
        </Card>
      ))}
    </Screen>
  );
}
