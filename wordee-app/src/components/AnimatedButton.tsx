import React, { useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';

interface AnimatedButtonProps {
  onPress: () => void;
  label: string;
  emoji?: string;
  backgroundColor: string;
  textColor?: string;
  style?: ViewStyle;
  disabled?: boolean;
}

export default function AnimatedButton({
  onPress,
  label,
  emoji,
  backgroundColor,
  textColor = '#FFFFFF',
  style,
  disabled,
}: AnimatedButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const shadowScale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.94, useNativeDriver: true }).start();
    Animated.timing(shadowScale, { toValue: 0.5, duration: 100, useNativeDriver: false }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, friction: 3, tension: 200, useNativeDriver: true }).start();
    Animated.spring(shadowScale, { toValue: 1, useNativeDriver: false }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        disabled={disabled}
        style={[styles.button, { backgroundColor, opacity: disabled ? 0.6 : 1 }]}
      >
        {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    height: 62,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  emoji: { fontSize: 22, marginRight: 10 },
  label: { fontSize: 18, fontWeight: '800', letterSpacing: 0.3 },
});
