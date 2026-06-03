import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Colors, Fonts } from '../theme/colors';

const { width: W, height: H } = Dimensions.get('window');
const APath = Animated.createAnimatedComponent(Path);

const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  x: (i / 18) * W + (i % 2 ? 12 : -12),
  color: [Colors.primary, Colors.accent, Colors.sand, Colors.primaryDark][i % 4],
  size: 7 + (i % 3) * 3,
  delay: (i % 6) * 60,
  drift: i % 2 ? 40 : -40,
}));

function Confetto({ x, color, size, delay, drift }: typeof CONFETTI[0]) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 1500, delay: 250 + delay, useNativeDriver: true }).start();
  }, []);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [-40, H * 0.7] });
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: [0, drift] });
  const opacity = t.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] });
  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '320deg'] });
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: H * 0.28,
        left: x,
        width: size,
        height: size * 1.4,
        borderRadius: 2,
        backgroundColor: color,
        opacity,
        transform: [{ translateY }, { translateX }, { rotate }],
      }}
    />
  );
}

export default function SuccessOverlay({ visible, message }: { visible: boolean; message?: string }) {
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const check = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      fade.setValue(0);
      pop.setValue(0);
      check.setValue(0);
      Animated.sequence([
        Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
        Animated.timing(check, { toValue: 1, duration: 350, useNativeDriver: false }),
      ]).start();
    } else {
      fade.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  const checkOffset = check.interpolate({ inputRange: [0, 1], outputRange: [44, 0] });

  return (
    <Animated.View style={[styles.overlay, { opacity: fade }]} pointerEvents="auto">
      {CONFETTI.map((c, i) => (
        <Confetto key={i} {...c} />
      ))}
      <Animated.View style={[styles.badge, { transform: [{ scale: pop }] }]}>
        <Svg width={92} height={92} viewBox="0 0 92 92">
          <Circle cx={46} cy={46} r={42} fill={Colors.primary} />
          <APath
            d="M28 47 L41 60 L65 33"
            stroke="#fff"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={44}
            strokeDashoffset={checkOffset}
          />
        </Svg>
      </Animated.View>
      <Animated.Text style={[styles.text, { opacity: check }]}>{message ?? 'Connexion réussie !'}</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(247,249,252,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  badge: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  text: {
    fontFamily: Fonts.title,
    fontSize: 22,
    color: Colors.text,
    marginTop: 22,
  },
});
