import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { C } from './src/theme';
import PlanScreen from './src/screens/PlanScreen';
import FoodScreen from './src/screens/FoodScreen';
import CoachScreen from './src/screens/CoachScreen';
import TrackScreen from './src/screens/TrackScreen';
import MoreScreen from './src/screens/MoreScreen';
import WorkoutLogScreen from './src/screens/WorkoutLogScreen';
import WeeklyScreen from './src/screens/WeeklyScreen';
import BodyScreen from './src/screens/BodyScreen';
import HealthScreen from './src/screens/HealthScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const TABS = [
  { key: 'plan', label: 'Jadwal', icon: 'barbell' },
  { key: 'food', label: 'Makan', icon: 'restaurant' },
  { key: 'coach', label: 'Coach', icon: 'chatbubbles' },
  { key: 'track', label: 'Aktivitas', icon: 'walk' },
  { key: 'more', label: 'Lainnya', icon: 'grid' },
];

const SUB = {
  weekly: WeeklyScreen,
  body: BodyScreen,
  log: WorkoutLogScreen,
  garmin: HealthScreen,
  profile: ProfileScreen,
};

export default function App() {
  const [tab, setTab] = useState('plan');
  const [sub, setSub] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const goTab = (key) => {
    setTab(key);
    setSub(null);
    setRefreshKey((k) => k + 1);
  };
  const openSub = (key) => {
    setTab('more');
    setSub(key);
  };

  // tombol back Android: tutup sub-layar dulu
  React.useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sub) {
        setSub(null);
        return true;
      }
      return false;
    });
    return () => h.remove();
  }, [sub]);

  let content;
  if (tab === 'plan') content = <PlanScreen />;
  else if (tab === 'food') content = <FoodScreen />;
  else if (tab === 'coach') content = <CoachScreen onOpenSettings={() => openSub('profile')} />;
  else if (tab === 'track') content = <TrackScreen />;
  else if (sub) {
    const Sub = SUB[sub];
    content = <Sub onBack={() => setSub(null)} refreshKey={refreshKey} />;
  } else content = <MoreScreen onOpen={openSub} />;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1 }}>{content}</View>
      <View style={styles.tabBar}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity key={t.key} style={styles.tab} onPress={() => goTab(t.key)} activeOpacity={0.7}>
              <Ionicons name={active ? t.icon : `${t.icon}-outline`} size={22} color={active ? C.accent : C.sub} />
              <Text style={[styles.tabText, active && { color: C.accent }]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingBottom: 18,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  tabText: { color: C.sub, fontSize: 11, fontWeight: '600' },
});
