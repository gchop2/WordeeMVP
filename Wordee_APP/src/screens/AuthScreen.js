// src/screens/AuthScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  Modal,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { supabase } from '../../supabase';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { LinearGradient } from 'expo-linear-gradient';
import ConfettiCannon from 'react-native-confetti-cannon';
WebBrowser.maybeCompleteAuthSession();

export default function AuthScreen() {
  const navigation = useNavigation();

  // Police
  const [fontsLoaded] = useFonts({ CopyDuck: require('../../assets/fonts/Copyduck.ttf') });

  // États
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [age, setAge] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showConsent, setShowConsent] = useState(false);
  const [showEmailNotice, setShowEmailNotice] = useState(false);
  const [showCompleteProfile, setShowCompleteProfile] = useState(false);

  // Animations
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // Vérifie s’il faut compléter le profil après OAuth
  useEffect(() => {
    async function checkProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: compte } = await supabase
          .from('Comptes')
          .select('username, age')
          .eq('id', user.id)
          .single();
        if (!compte || !compte.username || !compte.age) {
          setShowCompleteProfile(true);
          setMessage("Merci de compléter votre profil (nom d'utilisateur et âge).");
        }
      }
    }
    checkProfile();
  }, []);

  // Écoute l'événement de connexion pour naviguer
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session && !isSignUp) {
        // Redirection gérée ailleurs si besoin
      }
    });
    return () => subscription.unsubscribe();
  }, [navigation, isSignUp]);

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2a9d8f" />
      </View>
    );
  }

// Handler email/password
  const handleAuth = async () => {
    if (isSignUp && password !== confirmPassword) {
      setMessage("Les mots de passe ne correspondent pas.");
      return;
    }
    // SUPPRIMÉ : pas de check username/age ici !
    if (isSignUp && !showConsent) {
      setShowConsent(true);
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      if (isSignUp) {
        // 1. Création du compte dans Supabase Auth (AUCUNE action sur Comptes ici)
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;

        setShowEmailNotice(true);
        setTimeout(() => {
          setShowEmailNotice(false);
          setIsSignUp(false);
          setUsername('');
          setAge('');
          setEmail('');
          setPassword('');
          setConfirmPassword('');
        }, 3000);

      } else {
        // Connexion classique
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data?.user?.id) {
          // 1. Vérifie si le profil est complet (username, age)
          const { data: compte } = await supabase
            .from('Comptes')
            .select('username, age')
            .eq('id', data.user.id)
            .single();

          if (!compte || !compte.username || !compte.age) {
            setShowCompleteProfile(true);
            setMessage("Merci de compléter votre profil (nom d'utilisateur et âge).");
          } else {
            setMessage('Connexion réussie !');
          }
        }
      }
    } catch (err) {
      setMessage(err.message);
      console.log('Erreur handleAuth:', err);
    } finally {
      setLoading(false);
      setShowConsent(false);
    }
  };

  // Handler OAuth Google (inscription ou connexion selon isSignUp)
  const handleGoogleAuth = async () => {
    setLoading(true);
    setMessage('');
    try {
      // 1) proxy Expo
      const redirectUrl = AuthSession.makeRedirectUri({ useProxy: true });
      // 2) demande URL auth Google à Supabase
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectUrl },
      });
      if (error) throw error;
      // 3) ouvre navigateur / proxy
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
      // 4) échange le code -> session
      if (result.type === 'success' && result.url) {
        const {
          data: { session },
          error: urlError,
        } = await supabase.auth.getSessionFromUrl({ url: result.url, storeSession: true });
        if (urlError) throw urlError;
        if (isSignUp) {
          setShowCompleteProfile(true);
          setMessage("Inscription Google réussie, complétez votre profil.");
        }
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Complétion du profil après connexion
const handleCompleteProfile = async () => {
  if (!username || !age) {
    setMessage("Veuillez renseigner un nom d'utilisateur et votre âge.");
    return;
  }
  if (isNaN(parseInt(age, 10)) || parseInt(age, 10) <= 0) {
    setMessage("Merci d'entrer un âge valide.");
    return;
  }

  setLoading(true);
  setMessage('');
  try {
    // Récupère l'utilisateur actuellement connecté
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setMessage("Impossible de récupérer votre compte. Veuillez vous reconnecter.");
      return;
    }

    // Ici tu es authentifié → la policy RLS va autoriser !
    const { error: updateError } = await supabase
      .from('Comptes')
      .update({
        username: username,
        age: parseInt(age, 10),
        cgu_accepted: true,
        derniere_connexion: new Date(),
      })
      .eq('id', user.id);

    if (updateError) {
      setMessage("Erreur lors de la mise à jour du profil : " + updateError.message);
      return;
    }

    setShowCompleteProfile(false);
    setMessage("Profil complété ! Vous pouvez utiliser l'application.");
    setIsSignUp(false);

    setUsername('');
    setAge('');
  } catch (err) {
    setMessage("Une erreur est survenue : " + err.message);
  } finally {
    setLoading(false);
  }
};


  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        {/* Notification confirmation email */}
        <Modal transparent visible={showEmailNotice} animationType="fade">
          <View style={styles.modalContainer}>
            <View style={[styles.blurContainer, { alignItems: 'center', width: 300 }]}>
              <Ionicons name="mail-unread-outline" size={60} color="#2a9d8f" />
              <Text style={{ fontSize: 18, fontWeight: 'bold', marginVertical: 10, textAlign: 'center' }}>
                Confirmez votre email
              </Text>
              <Text style={{ textAlign: 'center', marginBottom: 10 }}>
                Un email de confirmation a été envoyé à votre adresse. Cliquez sur le lien reçu pour activer votre compte et pouvoir vous connecter.
              </Text>
            </View>
          </View>
        </Modal>

        {/* Modal consentement */}
        <Modal transparent visible={showConsent} animationType="fade">
          <View style={styles.modalContainer}>
            <View style={[styles.blurContainer, { alignItems: 'center', width: 300 }]}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' }}>
                Conditions d'utilisation
              </Text>
              <Text style={{ textAlign: 'center', marginBottom: 20 }}>
                En créant un compte, vous acceptez les conditions d'utilisation de Wordee.
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#e74c3c', flex: 1, marginRight: 5 }]}
                  onPress={() => { setShowConsent(false); }}
                  disabled={loading}
                >
                  <Text style={styles.buttonText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#2a9d8f', flex: 1, marginLeft: 5 }]}
                  onPress={() => { setShowConsent(false); setTimeout(() => handleAuth(), 100); }}
                  disabled={loading}
                >
                  <Text style={styles.buttonText}>Accepter</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Logo animé */}
        <Animated.Image
          source={require('../../assets/logo.png')}
          style={[styles.logo, { transform: [{ scale: pulseAnim }] }]}
          resizeMode="contain"
        />

        <Text style={styles.appName}>Wordee</Text>

        <Animated.View style={[styles.formWrapper, { transform: [{ scale: scaleAnim }] }]}>
          <BlurView intensity={40} tint="light" style={styles.blurContainer}>
            <Text style={styles.title}>
              {showCompleteProfile
                ? 'Complétez votre profil'
                : isSignUp
                ? 'Créer votre compte'
                : 'Bienvenue'}
            </Text>

            {/* ----------- FORMULAIRES ----------- */}
            {showCompleteProfile ? (
              <>
                {/* Modal profil après connexion */}
                <View style={styles.inputGroup}>
                  <Ionicons name="person-outline" size={20} style={styles.icon} />
                  <TextInput
                    placeholder="Nom d'utilisateur"
                    placeholderTextColor="#333"
                    style={styles.input}
                    value={username}
                    onChangeText={setUsername}
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Ionicons name="calendar-outline" size={20} style={styles.icon} />
                  <TextInput
                    placeholder="Âge"
                    placeholderTextColor="#333"
                    style={styles.input}
                    value={age}
                    onChangeText={setAge}
                    keyboardType="numeric"
                    maxLength={3}
                  />
                </View>
                <TouchableOpacity
                  style={[styles.button, styles.signUp]}
                  onPress={handleCompleteProfile}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Valider mon profil</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Formulaire d'inscription/connexion */}
                <View style={styles.inputGroup}>
                  <Ionicons name="mail-outline" size={20} style={styles.icon} />
                  <TextInput
                    placeholder="Email"
                    placeholderTextColor="#333"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Ionicons name="lock-closed-outline" size={20} style={styles.icon} />
                  <TextInput
                    placeholder="Mot de passe"
                    placeholderTextColor="#333"
                    secureTextEntry
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                  />
                </View>
                {isSignUp && (
                  <View style={styles.inputGroup}>
                    <Ionicons name="lock-closed-outline" size={20} style={styles.icon} />
                    <TextInput
                      placeholder="Confirmez le mot de passe"
                      placeholderTextColor="#333"
                      secureTextEntry
                      style={styles.input}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                    />
                  </View>
                )}
                <TouchableOpacity
                  style={[styles.button, isSignUp ? styles.signUp : styles.signIn]}
                  onPress={handleAuth}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>{isSignUp ? "S'inscrire" : "Se connecter"}</Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            {/* Bouton Google */}
            {!isSignUp && !showCompleteProfile && (
              <TouchableOpacity
                style={styles.googleBtnClassic}
                onPress={handleGoogleAuth}
                disabled={loading}
                activeOpacity={0.7}
              >
                <View style={styles.googleBtnIconCircle}>
                  <Image
                    source={require('../../assets/google_icon.png')}
                    style={{ width: 22, height: 22, resizeMode: 'contain' }}
                  />
                </View>
                <Text style={styles.googleBtnTextClassic}>Connexion avec Google</Text>
              </TouchableOpacity>
            )}

            {message ? (
              <View
                style={[
                  styles.messageBox,
                  message.toLowerCase().includes('succès') || message.toLowerCase().includes('réussi')
                    ? styles.messageSuccess
                    : styles.messageError,
                ]}
              >
                <Ionicons
                  name={
                    message.toLowerCase().includes('succès') || message.toLowerCase().includes('réussi')
                      ? 'checkmark-circle'
                      : 'alert-circle'
                  }
                  size={20}
                  color={
                    message.toLowerCase().includes('succès') || message.toLowerCase().includes('réussi')
                      ? '#27ae60'
                      : '#e67e22'
                  }
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[
                    styles.messageText,
                    message.toLowerCase().includes('succès') || message.toLowerCase().includes('réussi')
                      ? styles.messageTextSuccess
                      : styles.messageTextError,
                  ]}
                >
                  {message}
                </Text>
              </View>
            ) : null}

            {/* Switch entre connexion et inscription */}
            {!showCompleteProfile && (
              <TouchableOpacity
                onPress={() => {
                  setIsSignUp(!isSignUp);
                  setMessage('');
                  setEmail('');
                  setPassword('');
                  setConfirmPassword('');
                  setUsername('');
                  setAge('');
                }}
                style={styles.switchLink}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={isSignUp ? 'log-in-outline' : 'person-add-outline'}
                  size={18}
                  color="#2a9d8f"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.switchText}>
                  {isSignUp
                    ? "J'ai déjà un compte ? Connexion"
                    : 'Pas encore de compte ? Inscription'}
                </Text>
              </TouchableOpacity>
            )}
          </BlurView>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  successText: { color: '#fff', fontSize: 20, marginTop: 10 },
  logo: { width: 120, height: 120, marginBottom: 10 },
  appName: { fontFamily: 'CopyDuck', fontSize: 36, color: '#2a9d8f', marginBottom: 20 },
  formWrapper: { width: '100%' },
  blurContainer: { borderRadius: 20, padding: 25, backgroundColor: 'rgba(255,255,255,0.9)' },
  title: { fontSize: 22, fontWeight: '600', color: '#333', textAlign: 'center', marginBottom: 20 },
  inputGroup: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 25, paddingHorizontal: 15, marginBottom: 15, ...Platform.select({ android: { elevation: 2 }, ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 } }) },
  icon: { color: '#2a9d8f', marginRight: 10 },
  input: { flex: 1, height: 48, color: '#333' },
  button: { paddingVertical: 14, borderRadius: 25, marginBottom: 15 },
  signIn: { backgroundColor: '#2a9d8f' },
  signUp: { backgroundColor: '#21867a' },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16, fontWeight: '600' },
  switchText: { textAlign: 'center', color: '#2a9d8f', textDecorationLine: 'underline', marginBottom: 0, marginLeft: 6 },
  message: { textAlign: 'center', color: '#e74c3c', marginTop: 10 },
  consentModal: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    width: 300,
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginTop: 15,
    marginBottom: 5,
    backgroundColor: '#f9fafb',
    borderWidth: 1.5,
  },
  messageError: {
    borderColor: '#e67e22',
    backgroundColor: '#fff7ec',
  },
  messageSuccess: {
    borderColor: '#27ae60',
    backgroundColor: '#eafaf1',
  },
  messageText: {
    fontSize: 15,
    flex: 1,
  },
  messageTextError: {
    color: '#e67e22',
  },
  messageTextSuccess: {
    color: '#27ae60',
  },
  switchLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#e0f7f4',
  },
  googleBtnClassic: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dadce0',
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 18,
    marginBottom: 22,
    alignSelf: 'stretch',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  googleBtnIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  googleBtnTextClassic: {
    color: '#222',
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});
