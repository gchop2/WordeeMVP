import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, SCREEN_WIDTH } from '../../theme/colors';
import { AuthStackParamList } from '../../navigation/AuthNavigator';
import AnimatedInput from '../../components/AnimatedInput';
import AnimatedButton from '../../components/AnimatedButton';
import FloatingShape from '../../components/FloatingShape';

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Signup'> };

type Role = 'child' | 'parent';

const STEPS = ['Mon profil', 'Mon compte', 'C\'est parti !'];

export default function SignupScreen({ navigation }: Props) {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<Role>('child');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const cardAnim = useRef(new Animated.Value(60)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const stepSlide = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, friction: 5, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(cardAnim, { toValue: 0, friction: 7, useNativeDriver: true }),
        Animated.timing(cardOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.spring(progressAnim, {
      toValue: step / (STEPS.length - 1),
      friction: 6,
      useNativeDriver: false,
    }).start();
  }, [step]);

  const slideToStep = (nextStep: number) => {
    const direction = nextStep > step ? 1 : -1;
    Animated.sequence([
      Animated.timing(stepSlide, { toValue: -direction * 40, duration: 150, useNativeDriver: true }),
      Animated.timing(stepSlide, { toValue: direction * 40, duration: 0, useNativeDriver: true }),
      Animated.spring(stepSlide, { toValue: 0, friction: 7, useNativeDriver: true }),
    ]).start();
    setStep(nextStep);
  };

  const validateStep0 = () => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = 'Ton prénom, s\'il te plaît 😊';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep1 = () => {
    const e: Record<string, string> = {};
    if (!email.trim()) e.email = 'Adresse email requise';
    else if (!email.includes('@')) e.email = 'Email invalide 🤔';
    if (!password.trim()) e.password = 'Mot de passe requis';
    else if (password.length < 6) e.password = 'Minimum 6 caractères';
    if (password !== confirmPassword) e.confirmPassword = 'Les mots de passe ne correspondent pas';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (step === 0 && validateStep0()) slideToStep(1);
    else if (step === 1 && validateStep1()) slideToStep(2);
  };

  const handleSubmit = () => {
    setLoading(true);
    // TODO: Better Auth integration
    setTimeout(() => setLoading(false), 2000);
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const RoleButton = ({ value, emoji, label }: { value: Role; emoji: string; label: string }) => {
    const selected = role === value;
    const scaleAnim = useRef(new Animated.Value(selected ? 1.04 : 1)).current;

    useEffect(() => {
      Animated.spring(scaleAnim, {
        toValue: selected ? 1.04 : 1,
        friction: 4,
        useNativeDriver: true,
      }).start();
    }, [selected]);

    return (
      <Animated.View style={{ flex: 1, transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          onPress={() => setRole(value)}
          style={[styles.roleBtn, selected && styles.roleBtnActive]}
        >
          <Text style={styles.roleEmoji}>{emoji}</Text>
          <Text style={[styles.roleLabel, selected && styles.roleLabelActive]}>{label}</Text>
          {selected && <View style={styles.roleCheck}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>✓</Text></View>}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <LinearGradient colors={Colors.gradients.signup} style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <FloatingShape x={25} y={110} size={14} color={Colors.purple} delay={0} opacity={0.3} />
      <FloatingShape x={SCREEN_WIDTH - 40} y={150} size={18} color={Colors.accent} delay={400} opacity={0.25} />
      <FloatingShape x={SCREEN_WIDTH / 2 - 8} y={50} size={10} color={Colors.secondary} delay={700} opacity={0.35} shape="diamond" />

      <SafeAreaView style={{ flex: 1 }}>
        <TouchableOpacity onPress={() => (step > 0 ? slideToStep(step - 1) : navigation.goBack())} style={styles.backBtn}>
          <Text style={styles.backText}>{step > 0 ? '← Étape précédente' : '← Retour'}</Text>
        </TouchableOpacity>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* Logo */}
            <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }], alignItems: 'center' }}>
              <Image source={require('../../../assets/logo_background.png')} style={styles.logo} resizeMode="contain" />
            </Animated.View>

            {/* Card */}
            <Animated.View style={[styles.card, { opacity: cardOpacity, transform: [{ translateY: cardAnim }] }]}>

              {/* Progress bar */}
              <View style={styles.progressContainer}>
                <View style={styles.progressTrack}>
                  <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
                </View>
                <Text style={styles.progressLabel}>{STEPS[step]}</Text>
              </View>

              {/* Step dots */}
              <View style={styles.dots}>
                {STEPS.map((_, i) => (
                  <View key={i} style={[styles.dot, i <= step && styles.dotActive, i === step && styles.dotCurrent]} />
                ))}
              </View>

              <Animated.View style={{ transform: [{ translateX: stepSlide }] }}>

                {/* STEP 0 - Profile */}
                {step === 0 && (
                  <View>
                    <Text style={styles.title}>Rejoins l'aventure ! 🚀</Text>
                    <Text style={styles.subtitle}>Dis-nous qui tu es pour commencer</Text>

                    <AnimatedInput
                      label="Ton prénom"
                      icon="😊"
                      placeholder="Ex: Léa, Tom..."
                      value={firstName}
                      onChangeText={setFirstName}
                      error={errors.firstName}
                      autoCapitalize="words"
                    />

                    <Text style={styles.roleTitle}>Je suis...</Text>
                    <View style={styles.roleRow}>
                      <RoleButton value="child" emoji="🧒" label="Un enfant" />
                      <RoleButton value="parent" emoji="👨‍👩‍👦" label="Un parent" />
                    </View>
                  </View>
                )}

                {/* STEP 1 - Account */}
                {step === 1 && (
                  <View>
                    <Text style={styles.title}>Ton compte ✉️</Text>
                    <Text style={styles.subtitle}>Presque là ! Plus qu'un instant...</Text>

                    <AnimatedInput
                      label="Adresse email"
                      icon="✉️"
                      placeholder="ton@email.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={email}
                      onChangeText={setEmail}
                      error={errors.email}
                    />
                    <AnimatedInput
                      label="Mot de passe"
                      icon="🔒"
                      placeholder="Min. 6 caractères"
                      isPassword
                      value={password}
                      onChangeText={setPassword}
                      error={errors.password}
                    />
                    <AnimatedInput
                      label="Confirme ton mot de passe"
                      icon="🔐"
                      placeholder="Répète le mot de passe"
                      isPassword
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      error={errors.confirmPassword}
                    />
                  </View>
                )}

                {/* STEP 2 - Confirmation */}
                {step === 2 && (
                  <View style={styles.confirmView}>
                    <Text style={styles.confettiText}>🎉</Text>
                    <Text style={styles.title}>C'est parti, {firstName} !</Text>
                    <Text style={styles.subtitle}>
                      Ton compte est prêt. Lance-toi dans des histoires et apprends l'anglais en t'amusant ! 📚
                    </Text>

                    <View style={styles.summaryCard}>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryIcon}>😊</Text>
                        <Text style={styles.summaryValue}>{firstName}</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryIcon}>{role === 'child' ? '🧒' : '👨‍👩‍👦'}</Text>
                        <Text style={styles.summaryValue}>{role === 'child' ? 'Enfant' : 'Parent'}</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryIcon}>✉️</Text>
                        <Text style={styles.summaryValue} numberOfLines={1}>{email}</Text>
                      </View>
                    </View>
                  </View>
                )}
              </Animated.View>

              {step < 2 ? (
                <AnimatedButton
                  onPress={handleNext}
                  label="Continuer"
                  emoji="→"
                  backgroundColor={Colors.purple}
                  style={styles.nextBtn}
                />
              ) : (
                <AnimatedButton
                  onPress={handleSubmit}
                  label={loading ? 'Création...' : 'Créer mon compte !'}
                  emoji={loading ? '⏳' : '🌟'}
                  backgroundColor={Colors.secondary}
                  textColor={Colors.text}
                  disabled={loading}
                  style={styles.nextBtn}
                />
              )}

              {step === 0 && (
                <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.switchBtn}>
                  <Text style={styles.switchText}>
                    Déjà un compte ? <Text style={styles.switchLink}>Se connecter 👋</Text>
                  </Text>
                </TouchableOpacity>
              )}
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backBtn: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  backText: { fontSize: 16, color: '#7C3AED', fontWeight: '700' },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 20, paddingBottom: 40 },
  logo: { width: 100, height: 100, marginBottom: 8 },
  card: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.93)',
    borderRadius: 32,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  progressContainer: { marginBottom: 8 },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.purple,
    borderRadius: 10,
  },
  progressLabel: { fontSize: 12, color: Colors.textMuted, fontWeight: '700', textAlign: 'right' },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  dotActive: { backgroundColor: Colors.purple, opacity: 0.5 },
  dotCurrent: { width: 22, opacity: 1 },
  title: { fontSize: 26, fontWeight: '900', color: Colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: Colors.textMuted, fontWeight: '500', marginBottom: 24, lineHeight: 20 },
  roleTitle: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  roleRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  roleBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 18,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    position: 'relative',
  },
  roleBtnActive: { borderColor: Colors.purple, backgroundColor: '#F5F0FF' },
  roleEmoji: { fontSize: 32, marginBottom: 6 },
  roleLabel: { fontSize: 14, fontWeight: '700', color: Colors.textMuted },
  roleLabelActive: { color: Colors.purple },
  roleCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtn: { marginTop: 20 },
  switchBtn: { alignItems: 'center', marginTop: 20 },
  switchText: { fontSize: 14, color: Colors.textMuted },
  switchLink: { color: '#7C3AED', fontWeight: '800' },
  confirmView: { alignItems: 'center' },
  confettiText: { fontSize: 56, textAlign: 'center', marginBottom: 8 },
  summaryCard: {
    width: '100%',
    backgroundColor: '#F5F0FF',
    borderRadius: 20,
    padding: 18,
    marginTop: 16,
    gap: 12,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryIcon: { fontSize: 20 },
  summaryValue: { fontSize: 15, fontWeight: '700', color: Colors.text, flex: 1 },
});
