import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StatusBar, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Fonts } from '../theme/colors';
import OtterWalking from '../components/OtterWalking';

const { width: W, height: H } = Dimensions.get('window');

interface Props {
  onReady: () => void;
}

const SPARKLES = [
  { x: W / 2 - 115, y: H / 2 - 125, size: 9, delay: 0, color: '#e7cb8e' },
  { x: W / 2 + 95, y: H / 2 - 105, size: 7, delay: 250, color: '#ffffff' },
  { x: W / 2 - 85, y: H / 2 + 85, size: 8, delay: 450, color: '#e7cb8e' },
  { x: W / 2 + 105, y: H / 2 + 65, size: 6, delay: 650, color: '#ffffff' },
  { x: W / 2 - 55, y: H / 2 - 150, size: 6, delay: 850, color: '#ffffff' },
  { x: W / 2 + 65, y: H / 2 - 140, size: 7, delay: 350, color: '#e7cb8e' },
  { x: W / 2 + 130, y: H / 2 - 30, size: 5, delay: 550, color: '#ffffff' },
  { x: W / 2 - 140, y: H / 2 + 10, size: 5, delay: 150, color: '#e7cb8e' },
];

function Sparkle({ x, y, size, delay, color }: typeof SPARKLES[0]) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
        ]),
        Animated.delay(700),
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0, duration: 350, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 0, duration: 350, useNativeDriver: true }),
        ]),
        Animated.delay(900),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity,
        transform: [{ scale }],
      }}
    />
  );
}

export default function SplashScreen({ onReady }: Props) {
  const logoScale = useRef(new Animated.Value(0.2)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(16)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, friction: 4, tension: 50, useNativeDriver: true }),
      Animated.timing(logoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();

    Animated.sequence([
      Animated.delay(500),
      Animated.parallel([
        Animated.timing(titleOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(titleY, { toValue: 0, friction: 7, useNativeDriver: true }),
      ]),
      Animated.timing(taglineOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    Animated.timing(progress, {
      toValue: 1,
      duration: 2700,
      useNativeDriver: false,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 900, useNativeDriver: false }),
        Animated.timing(glow, { toValue: 0, duration: 900, useNativeDriver: false }),
      ])
    ).start();

    const t = setTimeout(onReady, 3000);
    return () => clearTimeout(t);
  }, []);

  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] });
  const glowRadius = glow.interpolate({ inputRange: [0, 1], outputRange: [5, 16] });

  return (
    <LinearGradient colors={['#0b2d2b', '#1a6e64', '#2a9d8f']} style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.blob, { width: 320, height: 320, top: -100, right: -100 }]} />
      <View style={[styles.blob, { width: 220, height: 220, bottom: -70, left: -70 }]} />
      <View style={[styles.blob, { width: 140, height: 140, top: H * 0.38, left: -45 }]} />

      {SPARKLES.map((s, i) => (
        <Sparkle key={i} {...s} />
      ))}

      <Animated.View
        style={{
          opacity: logoOpacity,
          transform: [{ scale: logoScale }],
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <OtterWalking size={180} />
      </Animated.View>

      <Animated.View
        style={{ opacity: titleOpacity, transform: [{ translateY: titleY }], alignItems: 'center' }}
      >
        <Text style={styles.title}>WORDEE</Text>
      </Animated.View>

      <Animated.Text style={[styles.tagline, { opacity: taglineOpacity }]}>
        L'aventure des mots t'attend ✨
      </Animated.Text>

      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFillWrap,
            { width: progressWidth, shadowOpacity: glowOpacity, shadowRadius: glowRadius },
          ]}
        >
          <LinearGradient
            colors={['#2a9d8f', '#e7cb8e']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.progressFill}
          />
        </Animated.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  blob: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  title: {
    fontFamily: Fonts.title,
    fontSize: 50,
    color: '#FFFFFF',
    letterSpacing: 3,
    textShadowColor: 'rgba(231,203,142,0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  tagline: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 10,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  progressTrack: {
    width: 190,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginTop: 60,
    justifyContent: 'center',
  },
  progressFillWrap: {
    height: 10,
    borderRadius: 5,
    shadowColor: '#e7cb8e',
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  progressFill: {
    flex: 1,
    borderRadius: 5,
  },
});
