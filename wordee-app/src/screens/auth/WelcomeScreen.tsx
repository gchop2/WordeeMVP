import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, SCREEN_WIDTH, SCREEN_HEIGHT } from '../../theme/colors';
import { AuthStackParamList } from '../../navigation/AuthNavigator';
import FloatingShape from '../../components/FloatingShape';
import AnimatedButton from '../../components/AnimatedButton';

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Welcome'> };

const BUBBLES = [
  { x: 15, y: 90, size: 22, color: Colors.accent, delay: 0, amplitude: 18, duration: 2200 },
  { x: SCREEN_WIDTH - 55, y: 140, size: 16, color: Colors.secondary, delay: 400, amplitude: 12, duration: 2800 },
  { x: 40, y: SCREEN_HEIGHT * 0.32, size: 28, color: Colors.primary, delay: 700, amplitude: 20, duration: 2000 },
  { x: SCREEN_WIDTH - 50, y: SCREEN_HEIGHT * 0.38, size: 18, color: Colors.purple, delay: 200, amplitude: 14, duration: 3000 },
  { x: 10, y: SCREEN_HEIGHT * 0.58, size: 14, color: Colors.green, delay: 900, amplitude: 10, duration: 2400 },
  { x: SCREEN_WIDTH - 70, y: SCREEN_HEIGHT * 0.62, size: 24, color: Colors.accent, delay: 500, amplitude: 16, duration: 2600 },
  { x: SCREEN_WIDTH / 2 - 15, y: 45, size: 14, color: Colors.secondary, delay: 600, amplitude: 12, duration: 2300 },
  { x: SCREEN_WIDTH / 2 + 45, y: SCREEN_HEIGHT * 0.72, size: 18, color: Colors.primary, delay: 100, amplitude: 15, duration: 2700 },
];

const DIAMONDS = [
  { x: SCREEN_WIDTH * 0.15, y: SCREEN_HEIGHT * 0.48, size: 10, color: Colors.secondary, delay: 300, amplitude: 8, duration: 1800, shape: 'diamond' as const },
  { x: SCREEN_WIDTH * 0.78, y: SCREEN_HEIGHT * 0.52, size: 10, color: Colors.purple, delay: 800, amplitude: 8, duration: 2100, shape: 'diamond' as const },
  { x: SCREEN_WIDTH * 0.55, y: SCREEN_HEIGHT * 0.85, size: 8, color: Colors.accent, delay: 1100, amplitude: 6, duration: 1900, shape: 'diamond' as const },
];

export default function WelcomeScreen({ navigation }: Props) {
  const logoScale = useRef(new Animated.Value(0.2)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoFloat = useRef(new Animated.Value(0)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(20)).current;

  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleY = useRef(new Animated.Value(20)).current;

  const buttonsOpacity = useRef(new Animated.Value(0)).current;
  const buttonsY = useRef(new Animated.Value(40)).current;

  const badgeOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Logo enters with spring bounce
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. After entrance: float + wobble loop
      Animated.loop(
        Animated.sequence([
          Animated.timing(logoFloat, { toValue: 1, duration: 1800, useNativeDriver: true }),
          Animated.timing(logoFloat, { toValue: 0, duration: 1800, useNativeDriver: true }),
        ])
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(logoRotate, { toValue: 1, duration: 2600, useNativeDriver: true }),
          Animated.timing(logoRotate, { toValue: -1, duration: 2600, useNativeDriver: true }),
          Animated.timing(logoRotate, { toValue: 0, duration: 2600, useNativeDriver: true }),
        ])
      ).start();
    });

    // 3. Staggered reveal of text + buttons
    Animated.stagger(180, [
      Animated.parallel([
        Animated.timing(titleOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(titleY, { toValue: 0, friction: 6, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(subtitleOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(subtitleY, { toValue: 0, friction: 6, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(buttonsOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.spring(buttonsY, { toValue: 0, friction: 5, useNativeDriver: true }),
      ]),
      Animated.timing(badgeOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  const translateY = logoFloat.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
  const rotate = logoRotate.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-4deg', '0deg', '4deg'] });

  return (
    <LinearGradient colors={Colors.gradients.welcome} style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {BUBBLES.map((b, i) => (
        <FloatingShape key={`bubble-${i}`} {...b} opacity={0.45} />
      ))}
      {DIAMONDS.map((d, i) => (
        <FloatingShape key={`diamond-${i}`} {...d} opacity={0.6} />
      ))}

      <SafeAreaView style={styles.inner}>
        {/* Logo */}
        <Animated.View
          style={{
            opacity: logoOpacity,
            transform: [{ scale: logoScale }, { translateY }, { rotate }],
            alignItems: 'center',
          }}
        >
          <Image
            source={require('../../../assets/logo_background.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Title */}
        <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleY }] }}>
          <Text style={styles.title}>Wordee</Text>
        </Animated.View>

        {/* Subtitle */}
        <Animated.View style={{ opacity: subtitleOpacity, transform: [{ translateY: subtitleY }], alignItems: 'center' }}>
          <Text style={styles.subtitle}>Apprends l'anglais</Text>
          <Text style={styles.subtitleAccent}>en t'amusant ! ✨</Text>
        </Animated.View>

        {/* Buttons */}
        <Animated.View style={[styles.buttonsContainer, { opacity: buttonsOpacity, transform: [{ translateY: buttonsY }] }]}>
          <AnimatedButton
            onPress={() => navigation.navigate('Login')}
            label="Se connecter"
            emoji="👋"
            backgroundColor={Colors.primary}
            style={styles.btn}
          />
          <AnimatedButton
            onPress={() => navigation.navigate('Signup')}
            label="Créer un compte"
            emoji="🚀"
            backgroundColor={Colors.secondary}
            textColor={Colors.text}
            style={styles.btn}
          />
        </Animated.View>

        {/* Badge */}
        <Animated.View style={[styles.badge, { opacity: badgeOpacity }]}>
          <Text style={styles.badgeText}>🌟 Plus de 100 histoires à découvrir</Text>
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  logo: {
    width: SCREEN_WIDTH * 0.65,
    height: SCREEN_WIDTH * 0.65,
    marginBottom: 8,
  },
  title: {
    fontSize: 52,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -1,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 22,
    color: Colors.text,
    fontWeight: '600',
    textAlign: 'center',
    opacity: 0.8,
  },
  subtitleAccent: {
    fontSize: 22,
    color: Colors.primaryDark,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 40,
  },
  buttonsContainer: { width: '100%', gap: 14 },
  btn: { width: '100%' },
  badge: {
    marginTop: 28,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 30,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    opacity: 0.8,
  },
});
