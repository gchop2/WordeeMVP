import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Fonts, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../theme/colors';
import FloatingInput from '../../components/FloatingInput';
import OtterMascot, { MascotField } from '../../components/OtterMascot';
import PasswordStrength from '../../components/PasswordStrength';
import SuccessOverlay from '../../components/SuccessOverlay';

type Mode = 'login' | 'signup';
type Role = 'child' | 'parent';

const SHEET_FULL = SCREEN_HEIGHT * 0.70;
const BASE_TOP = SCREEN_HEIGHT - SHEET_FULL;

const haptic = {
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  select: () => Haptics.selectionAsync().catch(() => {}),
  ok: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  err: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
};

// ─── Forme flottante (fond animé du hero) ──────────────────────────────────────

function Blob({ size, top, left, color, delay, range, duration }: any) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(a, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const translateY = a.interpolate({ inputRange: [0, 1], outputRange: [0, -range] });
  const translateX = a.interpolate({ inputRange: [0, 1], outputRange: [0, range * 0.4] });
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top,
        left,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: 0.16,
        transform: [{ translateY }, { translateX }],
      }}
    />
  );
}

// ─── Bouton principal ──────────────────────────────────────────────────────────

function PrimaryButton({ label, onPress, loading }: { label: string; onPress: () => void; loading?: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={[styles.primaryGlow, { transform: [{ scale }] }]}>
      <TouchableOpacity
        activeOpacity={0.92}
        disabled={loading}
        onPress={onPress}
        onPressIn={() => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start()}
      >
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryLabel}>{loading ? 'Patiente…' : label}</Text>
          {!loading && <Ionicons name="arrow-forward" size={19} color="#fff" style={{ marginLeft: 8 }} />}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Écran ─────────────────────────────────────────────────────────────────────

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [role, setRole] = useState<Role>('child');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [field, setField] = useState<MascotField>(null);

  // Entrée
  const brand = useRef(new Animated.Value(0)).current;
  const toggleAnim = useRef(new Animated.Value(0)).current; // 0 login, 1 signup
  const formFade = useRef(new Animated.Value(1)).current;
  const [toggleW, setToggleW] = useState(0);

  useEffect(() => {
    Animated.timing(brand, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    formFade.setValue(0);
    Animated.timing(formFade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [mode]);

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    haptic.select();
    setErrors({});
    setMode(m);
    Animated.spring(toggleAnim, { toValue: m === 'login' ? 0 : 1, friction: 8, tension: 90, useNativeDriver: true }).start();
  };

  const onEmailChange = (t: string) => setEmail(t);
  const gaze = field === 'email' ? Math.max(-1, Math.min(1, (email.length / 16) * 2 - 1)) : 0;

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === 'signup' && !firstName.trim()) e.firstName = 'Ton prénom, s\'il te plaît';
    if (!email.trim()) e.email = 'Adresse email requise';
    else if (!email.includes('@')) e.email = 'Email invalide';
    if (!password.trim()) e.password = 'Mot de passe requis';
    else if (mode === 'signup' && password.length < 6) e.password = 'Minimum 6 caractères';
    if (mode === 'signup' && confirm !== password) e.confirm = 'Les mots de passe ne correspondent pas';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    haptic.light();
    if (!validate()) {
      haptic.err();
      return;
    }
    setLoading(true);
    setField(null);
    // TODO: Supabase auth (login / signup selon `mode` + `role`)
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      haptic.ok();
      // Pas encore de home : on referme l'animation après un instant
      setTimeout(() => setSuccess(false), 2200);
    }, 1400);
  };

  const onToggleLayout = (e: LayoutChangeEvent) => setToggleW(e.nativeEvent.layout.width);
  const pillW = toggleW > 0 ? (toggleW - 8) / 2 : 0;
  const pillX = toggleAnim.interpolate({ inputRange: [0, 1], outputRange: [0, pillW] });

  const formStyle = {
    opacity: formFade,
    transform: [{ translateY: formFade.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
  };

  return (
    <View style={styles.container}>
      {/* Hero animé */}
      <LinearGradient colors={['#2a9d8f', '#21867a']} style={StyleSheet.absoluteFill} />
      <Blob size={150} top={70} left={-30} color="#ffffff" delay={0} range={26} duration={3200} />
      <Blob size={90} top={140} left={SCREEN_WIDTH - 70} color={Colors.sand} delay={500} range={20} duration={2800} />
      <Blob size={60} top={40} left={SCREEN_WIDTH * 0.55} color="#ffffff" delay={900} range={16} duration={3000} />

      <StatusBar barStyle="light-content" />

      {/* Contenu hero (loutre + marque) */}
      <Animated.View
        style={[
          styles.hero,
          { opacity: brand, transform: [{ translateY: brand.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] },
        ]}
      >
        <OtterMascot size={138} field={field} gaze={gaze} success={success} />
        <Text style={styles.wordmark}>Wordee</Text>
      </Animated.View>

      {/* Feuille fixe */}
      <View style={styles.sheet}>
        <View style={styles.handleZone}>
          <View style={styles.handle} />
        </View>

        <ScrollView
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Bascule */}
          <View style={styles.toggle} onLayout={onToggleLayout}>
            {pillW > 0 && <Animated.View style={[styles.pill, { width: pillW, transform: [{ translateX: pillX }] }]} />}
            <TouchableOpacity style={styles.tab} activeOpacity={0.8} onPress={() => switchMode('login')}>
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Connexion</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.tab} activeOpacity={0.8} onPress={() => switchMode('signup')}>
              <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>Inscription</Text>
            </TouchableOpacity>
          </View>

          <Animated.View style={formStyle}>
            {mode === 'signup' && (
              <View style={styles.roleRow}>
                {[
                  { value: 'child' as Role, icon: 'happy-outline', label: 'Enfant' },
                  { value: 'parent' as Role, icon: 'person-outline', label: 'Parent' },
                ].map((r) => {
                  const active = role === r.value;
                  return (
                    <TouchableOpacity
                      key={r.value}
                      activeOpacity={0.85}
                      onPress={() => {
                        haptic.select();
                        setRole(r.value);
                      }}
                      style={[styles.roleChip, active && styles.roleChipActive]}
                    >
                      <Ionicons
                        name={r.icon as keyof typeof Ionicons.glyphMap}
                        size={18}
                        color={active ? Colors.primaryDark : Colors.textMuted}
                      />
                      <Text style={[styles.roleText, active && styles.roleTextActive]}>{r.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {mode === 'signup' && (
              <FloatingInput
                label="Prénom"
                iconName="person-circle-outline"
                autoCapitalize="words"
                value={firstName}
                onChangeText={setFirstName}
                error={errors.firstName}
                onFocus={() => setField(null)}
              />
            )}

            <FloatingInput
              label="Adresse email"
              iconName="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={onEmailChange}
              error={errors.email}
              onFocus={() => setField('email')}
              onBlur={() => setField((f) => (f === 'email' ? null : f))}
            />

            <FloatingInput
              label="Mot de passe"
              iconName="lock-closed-outline"
              isPassword
              value={password}
              onChangeText={setPassword}
              error={errors.password}
              onFocus={() => setField('password')}
              onBlur={() => setField((f) => (f === 'password' ? null : f))}
            />

            {mode === 'signup' && <PasswordStrength password={password} />}

            {mode === 'signup' && (
              <FloatingInput
                label="Confirme le mot de passe"
                iconName="lock-closed-outline"
                isPassword
                value={confirm}
                onChangeText={setConfirm}
                error={errors.confirm}
                onFocus={() => setField('password')}
                onBlur={() => setField((f) => (f === 'password' ? null : f))}
              />
            )}

            {mode === 'login' && (
              <TouchableOpacity style={styles.forgotBtn} hitSlop={8}>
                <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
              </TouchableOpacity>
            )}
          </Animated.View>

          <View style={{ marginTop: mode === 'login' ? 4 : 8 }}>
            <PrimaryButton
              label={mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
              onPress={handleSubmit}
              loading={loading}
            />
          </View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou continuer avec</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.socialRow}>
            <TouchableOpacity activeOpacity={0.85} style={styles.socialBtn} onPress={haptic.light}>
              <Ionicons name="logo-google" size={20} color="#EA4335" />
              <Text style={styles.socialLabel}>Google</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} style={[styles.socialBtn, styles.appleBtn]} onPress={haptic.light}>
              <Ionicons name="logo-apple" size={21} color="#fff" />
              <Text style={[styles.socialLabel, { color: '#fff' }]}>Apple</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </View>

      <SuccessOverlay visible={success} message={mode === 'login' ? 'Connexion réussie !' : 'Compte créé !'} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#21867a' },

  hero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: BASE_TOP + 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Platform.OS === 'ios' ? 30 : 16,
  },
  wordmark: {
    fontFamily: Fonts.title,
    fontSize: 34,
    color: '#fff',
    letterSpacing: 1,
    marginTop: 2,
    textShadowColor: 'rgba(231,203,142,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },

  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: BASE_TOP,
    bottom: 0,
    backgroundColor: Colors.bg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 20,
  },
  handleZone: { alignItems: 'center', paddingTop: 12, paddingBottom: 6 },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.border },

  sheetContent: { paddingHorizontal: 26, paddingTop: 28, paddingBottom: 60 },

  toggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(42,157,143,0.10)',
    borderRadius: 16,
    padding: 4,
    marginBottom: 22,
    position: 'relative',
  },
  pill: {
    position: 'absolute',
    top: 4,
    left: 4,
    bottom: 4,
    backgroundColor: Colors.white,
    borderRadius: 12,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontFamily: Fonts.body, fontSize: 15, fontWeight: '700', color: Colors.textMuted },
  tabTextActive: { color: Colors.primaryDark },

  roleRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  roleChipActive: { borderColor: Colors.primary, backgroundColor: 'rgba(42,157,143,0.08)' },
  roleText: { fontFamily: Fonts.body, fontSize: 14, fontWeight: '700', color: Colors.textMuted },
  roleTextActive: { color: Colors.primaryDark },

  forgotBtn: { alignSelf: 'flex-end', marginTop: 2, marginBottom: 6 },
  forgotText: { fontFamily: Fonts.body, fontSize: 13, color: Colors.primaryDark, fontWeight: '700' },

  primaryGlow: {
    borderRadius: 18,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 8,
  },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 58, borderRadius: 18 },
  primaryLabel: { fontFamily: Fonts.body, fontSize: 17, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },

  divider: { flexDirection: 'row', alignItems: 'center', marginTop: 32, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { marginHorizontal: 12, fontFamily: Fonts.body, color: Colors.textMuted, fontSize: 12.5 },

  socialRow: { flexDirection: 'row', gap: 12 },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  appleBtn: { backgroundColor: '#111', borderColor: '#111' },
  socialLabel: { fontFamily: Fonts.body, fontSize: 15, fontWeight: '700', color: Colors.text },
});
