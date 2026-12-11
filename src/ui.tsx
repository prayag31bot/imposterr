import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';

export const C = { ink: '#050a1c', blue: '#2f4bd0', line: '#2b8be0', red: '#b3141a', gold: '#f7c531', cyan: '#3aa8ee' };

export function Screen({ children }: any) {
  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
        <View style={{ flex: 1, backgroundColor: '#0a2748' }} />
        <View style={{ flex: 1, backgroundColor: '#3d0a0f' }} />
      </View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,7,20,0.62)' }]} />
      <View style={{ flex: 1, paddingTop: (StatusBar.currentHeight || 24) + 8, paddingHorizontal: 16, paddingBottom: 16 }}>{children}</View>
    </View>
  );
}

export function Btn({ t, onPress, color = C.blue, disabled, style }: any) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 56, borderRadius: 14, backgroundColor: color, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, opacity: disabled ? 0.4 : 1, elevation: 4, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{t}</Text>
    </Pressable>
  );
}

export function Card({ children, style, onPress, sel, label }: any) {
  const base = { backgroundColor: sel === false ? 'rgba(30,34,48,.85)' : 'rgba(16,49,92,.88)', borderRadius: 16, borderWidth: 2, borderColor: sel === false ? '#2a2f42' : C.line, padding: 14 };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [base, style, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}>{children}</Pressable>
  );
}

export const T = ({ children, size = 16, color = '#fff', bold, style, ...r }: any) => (
  <Text style={[{ fontSize: size, color, fontWeight: bold ? '800' : '400' }, style]} {...r}>{children}</Text>
);

export const Icon = ({ e, onPress, label }: any) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8}
    style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(5,10,28,.85)', alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ fontSize: 22, color: '#fff' }}>{e}</Text>
  </Pressable>
);

export function Pop({ children, on = true, style }: any) {
  const v = useRef(new Animated.Value(on ? 0 : 1)).current;
  useEffect(() => { if (on) Animated.spring(v, { toValue: 1, useNativeDriver: true }).start(); }, []);
  return <Animated.View style={[{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }, style]}>{children}</Animated.View>;
}
