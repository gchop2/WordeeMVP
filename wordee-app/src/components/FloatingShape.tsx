import React, { useEffect, useRef } from 'react';
import { Animated, ViewStyle } from 'react-native';

interface FloatingShapeProps {
  x: number;
  y: number;
  size: number;
  color: string;
  delay?: number;
  amplitude?: number;
  duration?: number;
  shape?: 'circle' | 'diamond';
  opacity?: number;
}

export default function FloatingShape({
  x,
  y,
  size,
  color,
  delay = 0,
  amplitude = 15,
  duration = 2500,
  shape = 'circle',
  opacity = 0.5,
}: FloatingShapeProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(opacity)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timeout = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, { toValue: 1, duration, useNativeDriver: true }),
          Animated.timing(floatAnim, { toValue: 0, duration, useNativeDriver: true }),
        ])
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(opacityAnim, { toValue: opacity * 0.4, duration: duration * 0.8, useNativeDriver: true }),
          Animated.timing(opacityAnim, { toValue: opacity, duration: duration * 0.8, useNativeDriver: true }),
        ])
      ).start();

      if (shape === 'diamond') {
        Animated.loop(
          Animated.sequence([
            Animated.timing(rotateAnim, { toValue: 1, duration: duration * 2, useNativeDriver: true }),
            Animated.timing(rotateAnim, { toValue: 0, duration: duration * 2, useNativeDriver: true }),
          ])
        ).start();
      }
    }, delay);

    return () => clearTimeout(timeout);
  }, []);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -amplitude],
  });

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['45deg', '90deg'],
  });

  const shapeStyle: ViewStyle =
    shape === 'circle'
      ? { borderRadius: size / 2 }
      : { borderRadius: size * 0.15, transform: [{ rotate: '45deg' }] };

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        backgroundColor: color,
        opacity: opacityAnim,
        transform: [{ translateY }, ...(shape === 'diamond' ? [{ rotate }] : [])],
        ...shapeStyle,
      }}
    />
  );
}
