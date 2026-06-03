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

type Props = { navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'> };

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cardAnim = useRef(new Animated.Value(60)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const logoAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, friction: 5, useNativeDriver: true }),
        Animated.timing(logoAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(cardAnim, { toValue: 0, friction: 7, useNativeDriver: true }),
        Animated.timing(cardOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Remplis tous les champs ! 😊');
      shake();
      return;
    }
    setError('');
    setLoading(true);
    // TODO: Better Auth integration
    setTimeout(() => setLoading(false), 1500);
  };

  return (
    <LinearGradient colors={Colors.gradients.login} style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <FloatingShape x={20} y={100} size={16} color={Colors.primary} delay={0} opacity={0.3} />
      <FloatingShape x={SCREEN_WIDTH - 45} y={160} size={12} color={Colors.green} delay={500} opacity={0.3} />
      <FloatingShape x={SCREEN_WIDTH - 35} y={SCREEN_WIDTH * 0.9} size={18} color={Colors.secondary} delay={300} opacity={0.25} />

      <SafeAreaView style={{ flex: 1 }}>
        {/* Back button */}
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Logo */}
            <Animated.View
              style={{
                opacity: logoAnim,
                transform: [{ scale: logoScale }],
                alignItems: 'center',
              }}
            >
              <Image
                source={require('../../../assets/logo_background.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </Animated.View>

            {/* Card */}
            <Animated.View
              style={[
                styles.card,
                {
                  opacity: cardOpacity,
                  transform: [{ translateY: cardAnim }, { translateX: shakeAnim }],
                },
              ]}
            >
              <Text style={styles.title}>Bon retour ! 👋</Text>
              <Text style={styles.subtitle}>Connecte-toi pour continuer ton aventure</Text>

              {error ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>⚠️  {error}</Text>
                </View>
              ) : null}

              <View style={styles.form}>
                <AnimatedInput
                  label="Adresse email"
                  icon="✉️"
                  placeholder="ton@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
                <AnimatedInput
                  label="Mot de passe"
                  icon="🔒"
                  placeholder="••••••••"
                  isPassword
                  value={password}
                  onChangeText={setPassword}
                />

                <TouchableOpacity style={styles.forgotBtn}>
                  <Text style={styles.forgotText}>Mot de passe oublié ? 🤔</Text>
                </TouchableOpacity>
              </View>

              <AnimatedButton
                onPress={handleLogin}
                label={loading ? 'Connexion...' : 'Se connecter'}
                emoji={loading ? '⏳' : '✨'}
                backgroundColor={Colors.primary}
                disabled={loading}
                style={styles.submitBtn}
              />

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>ou</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity onPress={() => navigation.navigate('Signup')} style={styles.switchBtn}>
                <Text style={styles.switchText}>
                  Pas encore de compte ?{' '}
                  <Text style={styles.switchLink}>Inscris-toi 🚀</Text>
                </Text>
              </TouchableOpacity>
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
  backText: { fontSize: 16, color: Colors.primaryDark, fontWeight: '700' },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 20, paddingBottom: 40 },
  logo: { width: 110, height: 110, marginBottom: 8 },
  card: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 32,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textMuted,
    fontWeight: '500',
    marginBottom: 24,
  },
  errorBanner: {
    backgroundColor: '#FFF0F0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
  },
  errorText: { color: Colors.accent, fontWeight: '700', fontSize: 14 },
  form: { gap: 4 },
  forgotBtn: { alignSelf: 'flex-end', marginTop: 4, marginBottom: 8 },
  forgotText: { fontSize: 13, color: Colors.primary, fontWeight: '700' },
  submitBtn: { marginTop: 8 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { marginHorizontal: 12, color: Colors.textMuted, fontWeight: '600' },
  switchBtn: { alignItems: 'center' },
  switchText: { fontSize: 15, color: Colors.textMuted, textAlign: 'center' },
  switchLink: { color: Colors.primaryDark, fontWeight: '800' },
});
