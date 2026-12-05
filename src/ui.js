import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, R, TOP } from './theme';

export function Screen({ title, subtitle, onBack, right, scroll = true, children }) {
  return (
    <View style={s.screen}>
      <View style={s.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={s.back} hitSlop={10}>
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          {!!subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
        </View>
        {right}
      </View>
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 20, paddingTop: 8 }}>{children}</View>
      )}
    </View>
  );
}

export function Card({ children, style, onPress, onLongPress }) {
  const Comp = onPress || onLongPress ? TouchableOpacity : View;
  return (
    <Comp style={[s.card, style]} onPress={onPress} onLongPress={onLongPress} activeOpacity={0.7}>
      {children}
    </Comp>
  );
}

export function Btn({ title, onPress, variant = 'primary', icon, disabled, style, small }) {
  const bg = variant === 'primary' ? C.accent : variant === 'danger' ? C.danger : variant === 'ghost' ? 'transparent' : C.card2;
  const fg = variant === 'primary' ? C.accentText : variant === 'danger' ? '#fff' : C.text;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[
        s.btn,
        small && { paddingVertical: 8, paddingHorizontal: 12 },
        { backgroundColor: bg, opacity: disabled ? 0.5 : 1 },
        variant === 'ghost' && { borderWidth: 1, borderColor: C.border },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={small ? 16 : 18} color={fg} style={{ marginRight: 6 }} />}
      <Text style={[s.btnText, { color: fg }, small && { fontSize: 13 }]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.chip, active && s.chipActive]} activeOpacity={0.8}>
      <Text style={[s.chipText, active && { color: C.accentText, fontWeight: '700' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function Input({ label, style, wrapStyle, ...props }) {
  return (
    <View style={[{ marginBottom: 12 }, wrapStyle]}>
      {!!label && <Text style={s.label}>{label}</Text>}
      <TextInput
        placeholderTextColor={C.sub}
        selectionColor={C.accent}
        {...props}
        style={[s.input, props.multiline && { height: 90, textAlignVertical: 'top' }, style]}
      />
    </View>
  );
}

export function Stat({ label, value, unit, style }) {
  return (
    <View style={[{ flex: 1 }, style]}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={s.statValue}>
        {value}
        {!!unit && <Text style={s.statUnit}> {unit}</Text>}
      </Text>
    </View>
  );
}

export function Section({ title, right }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionText}>{title}</Text>
      {right}
    </View>
  );
}

export function Bar({ value, max, color = C.accent, height = 8 }) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <View style={{ height, backgroundColor: C.card2, borderRadius: height / 2, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height, backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

export const Muted = ({ children, style }) => <Text style={[{ color: C.sub, fontSize: 13 }, style]}>{children}</Text>;
export const Bold = ({ children, style }) => <Text style={[{ color: C.text, fontWeight: '700' }, style]}>{children}</Text>;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: TOP, paddingHorizontal: 20, paddingBottom: 12 },
  back: { marginRight: 8, marginLeft: -6 },
  title: { color: C.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: C.sub, marginTop: 2 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 13, paddingHorizontal: 18, borderRadius: R.md },
  btnText: { fontWeight: '700', fontSize: 15 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, marginRight: 8 },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.text },
  label: { color: C.sub, fontSize: 12, marginBottom: 6, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: C.card2, color: C.text, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, borderWidth: 1, borderColor: C.border },
  statLabel: { color: C.sub, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  statValue: { color: C.text, fontSize: 24, fontWeight: '800', marginTop: 2 },
  statUnit: { color: C.sub, fontSize: 13, fontWeight: '600' },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 10 },
  sectionText: { color: C.text, fontSize: 18, fontWeight: '700' },
});
