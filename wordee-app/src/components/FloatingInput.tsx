import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts } from '../theme/colors';

interface FloatingInputProps extends TextInputProps {
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  isPassword?: boolean;
  error?: string;
}

export default function FloatingInput({ label, iconName, isPassword, error, value, ...props }: FloatingInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const floated = focused || !!value;
  const float = useRef(new Animated.Value(value ? 1 : 0)).current;
  const focusAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(float, { toValue: floated ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [floated]);

  useEffect(() => {
    Animated.timing(focusAnim, { toValue: focused ? 1 : 0, duration: 180, useNativeDriver: false }).start();
  }, [focused]);

  const animatedBorder = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.border, Colors.primary],
  });
  const shadowOpacity = focusAnim.interpolate({ inputRange: [0, 1], outputRange: [0.04, 0.18] });
  const labelTop = float.interpolate({ inputRange: [0, 1], outputRange: [20, 8] });
  const labelSize = float.interpolate({ inputRange: [0, 1], outputRange: [15, 11.5] });
  const animatedLabelColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.textMuted, Colors.primary],
  });

  const iconColor = error ? Colors.accent : focused ? Colors.primary : Colors.textMuted;

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[
          styles.field,
          {
            borderColor: error ? Colors.accent : animatedBorder,
            shadowColor: error ? Colors.accent : Colors.primary,
            shadowOpacity: error ? 0.18 : shadowOpacity,
            shadowOffset: { width: 0, height: 6 },
            shadowRadius: 12,
            elevation: focused ? 3 : 1,
          },
        ]}
      >
        <Ionicons name={iconName} size={20} color={iconColor} style={styles.icon} />

        <View style={styles.inputArea}>
          <Animated.Text
            style={[
              styles.label,
              { top: labelTop, fontSize: labelSize, color: error ? Colors.accent : animatedLabelColor },
            ]}
            pointerEvents="none"
          >
            {label}
          </Animated.Text>
          <TextInput
            {...props}
            value={value}
            secureTextEntry={isPassword && !showPassword}
            onFocus={(e) => {
              setFocused(true);
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              props.onBlur?.(e);
            }}
            style={styles.input}
            selectionColor={Colors.primary}
          />
        </View>

        {isPassword && (
          <TouchableOpacity onPress={() => setShowPassword((s) => !s)} hitSlop={8} style={styles.eyeBtn}>
            <Ionicons
              name={showPassword ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={Colors.textMuted}
            />
          </TouchableOpacity>
        )}
      </Animated.View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 62,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  icon: { marginRight: 10 },
  inputArea: { flex: 1, height: '100%', position: 'relative', justifyContent: 'center' },
  label: {
    position: 'absolute',
    left: 0,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  input: {
    height: '100%',
    width: '100%',
    paddingTop: 20,
    paddingBottom: 4,
    fontFamily: Fonts.body,
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
  },
  eyeBtn: { paddingLeft: 8 },
  error: {
    fontFamily: Fonts.body,
    color: Colors.accent,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 5,
    marginLeft: 4,
  },
});
