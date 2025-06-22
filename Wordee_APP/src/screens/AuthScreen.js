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
  Vibration
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { supabase } from '../../supabase';

export default function AuthScreen() {
  // Charger la police CopyDuck
  const [fontsLoaded] = useFonts({ CopyDuck: require('../../assets/fonts/Copyduck.ttf') });

  // États
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  // Animations
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
      ])
    ).start();
  }, []);

  // Loader police
  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2a9d8f" />
      </View>
    );
  }

  const handleAuth = async () => {
    if (isSignUp && password !== confirmPassword) {
      setMessage("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        // Vibration de succès
        Vibration.vibrate(500);
        // montrer indicateur et revenir au login
        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
          setIsSignUp(false);
          setUsername(''); setEmail(''); setPassword(''); setConfirmPassword('');
        }, 2000);
      } else {
        const { error } = await supabase.auth.signIn({ email, password });
        if (error) throw error;
        setMessage('Connexion réussie !');
      }
    } catch (err) {
      setMessage(err.message);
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
        {/* Modal succès inscription */}
        <Modal transparent visible={showSuccess} animationType="fade">
          <View style={styles.modalContainer}>
            <Ionicons name="checkmark-circle" size={80} color="#00b894" />
            <Text style={styles.successText}>Compte créé !</Text>
          </View>
        </Modal>

        {/* Logo animé */}
        <Animated.Image
          source={require('../../assets/logo.png')}
          style={[styles.logo, { transform: [{ scale: pulseAnim }] }]}
          resizeMode="contain"
        />

        {/* App Name en CopyDuck */}
        <Text style={styles.appName}>Wordee</Text>

        <Animated.View style={[styles.formWrapper, { transform: [{ scale: scaleAnim }] }]}>  
          <BlurView intensity={40} tint="light" style={styles.blurContainer}>
            <Text style={styles.title}>{isSignUp ? 'Créer votre compte' : 'Bienvenue'}</Text>

            {isSignUp && (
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
            )}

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

            <TouchableOpacity onPress={() => { setIsSignUp(!isSignUp); setMessage(''); }}>
              <Text style={styles.switchText}>
                {isSignUp ? 'J\'ai déjà un compte ? Connexion' : 'Pas encore de compte ? Inscription'}
              </Text>
            </TouchableOpacity>

            {message ? <Text style={styles.message}>{message}</Text> : null}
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
  switchText: { textAlign: 'center', color: '#2a9d8f', textDecorationLine: 'underline', marginBottom: 10 },
  message: { textAlign: 'center', color: '#e74c3c', marginTop: 10 }
});
