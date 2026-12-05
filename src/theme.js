import { Platform, StatusBar } from 'react-native';

export const C = {
  bg: '#0B0E13',
  card: '#141A22',
  card2: '#1C2430',
  border: '#263041',
  text: '#F2F5F9',
  sub: '#8B97A8',
  accent: '#B6FF3B',
  accentText: '#0B0E13',
  danger: '#FF5C5C',
  ok: '#3DDC84',
  warn: '#FFB547',
};

export const R = { sm: 10, md: 14, lg: 20 };

export const TOP = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : 56;
