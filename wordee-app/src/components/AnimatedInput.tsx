import React, { useRef, useState } from 'react';
import { Animated, Text, TextInput, TextInputProps, TouchableOpacity, View, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

interface AnimatedInputProps extends TextInputProps {
  label: string;
  icon: string;
  isPassword?: boolean;
  error?: string;
}

export default function AnimatedInput({ label, icon, isPassword, error, ...props }: AnimatedInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const borderAnim = useRef(new Animated.Value(0)).current;
  const labelAnim = useRef(new Animated.Value(1)).current;

  const handleFocus = () => {
    Animated.spring(scaleAnim, { toValue: 1.02, useNativeDriver: true }).start();
    Animated.timing(borderAnim, { toValue: 1, duration: 200, useNativeDriver: false }).start();
    Animated.spring(labelAnim, { toValue: 1.05, useNativeDriver: true }).start();
    props.onFocus?.({} as any);
  };

  const handleBlur = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
    Animated.timing(borderAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    Animated.spring(labelAnim, { toValue: 1, useNativeDriver: true }).start();
    props.onBlur?.({} as any);
  };

  const borderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.border, Colors.primary],
  });

  const shadowOpacity = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.15],
  });

  return (
    <View style={styles.wrapper}>
      <Animated.Text style={[styles.label, { transform: [{ scale: labelAnim }] }]}>
        {icon}  {label}
      </Animated.Text>
      <Animated.View
        style={[
          styles.container,
          {
            borderColor,
            shadowOpacity,
            shadowColor: Colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowRadius: 8,
            elevation: 2,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <TextInput
          {...props}
          secureTextEntry={isPassword && !showPassword}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={styles.input}
          placeholderTextColor="#C0CAD4"
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
            <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '🙈'}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 8,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 56,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500',
  },
  eyeBtn: { padding: 6 },
  eyeIcon: { fontSize: 18 },
  error: { color: Colors.accent, fontSize: 13, marginTop: 4, marginLeft: 4, fontWeight: '600' },
});
