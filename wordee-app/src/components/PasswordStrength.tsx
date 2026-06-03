import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Colors, Fonts } from '../theme/colors';

export function scorePassword(pw: string): number {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 4);
}

const LEVELS = [
  { label: '', color: Colors.border },
  { label: 'Faible', color: Colors.accent },
  { label: 'Moyen', color: '#e0a44e' },
  { label: 'Bon', color: '#4bb39a' },
  { label: 'Excellent', color: Colors.primary },
];

export default function PasswordStrength({ password }: { password: string }) {
  const score = scorePassword(password);
  const level = LEVELS[score];
  const anims = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    anims.forEach((a, i) => {
      Animated.timing(a, {
        toValue: i < score ? 1 : 0,
        duration: 220,
        useNativeDriver: false,
      }).start();
    });
  }, [score]);

  if (!password) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.bars}>
        {anims.map((a, i) => (
          <Animated.View
            key={i}
            style={[
              styles.bar,
              {
                backgroundColor: a.interpolate({
                  inputRange: [0, 1],
                  outputRange: [Colors.border, level.color],
                }),
              },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.label, { color: level.color }]}>{level.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: -6, marginBottom: 12, paddingHorizontal: 2 },
  bars: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
  label: { fontFamily: Fonts.body, fontSize: 11.5, fontWeight: '700', marginTop: 5, alignSelf: 'flex-end' },
});
