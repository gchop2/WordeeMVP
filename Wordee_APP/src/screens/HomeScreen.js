import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { supabase } from '../../supabase'; // adapte le chemin selon ton projet

import { KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback } from 'react-native';


export default function HomeScreen() {
  // Gestion du profil obligatoire
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileUsername, setProfileUsername] = useState('');
  const [profileAge, setProfileAge] = useState('');
  const [profileError, setProfileError] = useState('');



  useEffect(() => {
    // Vérifie si l'utilisateur a un profil incomplet au montage
    (async () => {
      setLoadingProfile(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: compte, error } = await supabase
          .from('Comptes')
          .select('username, age')
          .eq('id', user.id)
          .single();

        if (error) {
          setProfileError("Impossible de charger le profil.");
          setProfileModalVisible(true);
        } else if (!compte || !compte.username || !compte.age) {
          setProfileModalVisible(true);
        }
      }
      setLoadingProfile(false);
    })();
  }, []);

  const handleSaveProfile = async () => {
    setProfileError('');
    if (!profileUsername || !profileAge) {
      setProfileError("Renseigne un nom d'utilisateur et ton âge.");
      return;
    }
    if (isNaN(parseInt(profileAge, 10)) || parseInt(profileAge, 10) <= 0) {
      setProfileError("Merci d'entrer un âge valide.");
      return;
    }

    setLoadingProfile(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setProfileError("Non connecté.");
      setLoadingProfile(false);
      return;
    }

    const { error } = await supabase
      .from('Comptes')
      .update({
        username: profileUsername,
        age: parseInt(profileAge, 10),
        cgu_accepted: true,        // << Passe la CGU à TRUE
        derniere_connexion: new Date(),
      })
      .eq('id', user.id);

    setLoadingProfile(false);

    if (error) {
      setProfileError("Erreur : " + error.message);
    } else {
      setProfileModalVisible(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Modal forçage profil */}
      <Modal
  visible={profileModalVisible}
  animationType="fade"
  transparent
>
  <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
    <View style={styles.modalBackdrop}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ width: '100%', alignItems: 'center', flex: 1, justifyContent: 'center' }}
        keyboardVerticalOffset={40} // Ajuste si tu as une barre d’en-tête
      >
        <View style={styles.modalCard}>
          <View style={styles.modalIconCircle}>
            <Text style={{ fontSize: 40, color: '#2a9d8f' }}>👋</Text>
          </View>
          <Text style={styles.modalTitle}>
            Bienvenue sur Wordee&nbsp;!
          </Text>
          <Text style={styles.modalSubTitle}>
            Commence par choisir ton pseudo et {'\n'} ton âge pour débloquer les histoires.
          </Text>
          <TextInput
            placeholder="Nom d'utilisateur"
            style={styles.input}
            value={profileUsername}
            onChangeText={setProfileUsername}
            autoCapitalize="none"
            placeholderTextColor="#79c7b7"
          />
          <TextInput
            placeholder="Âge"
            style={styles.input}
            value={profileAge}
            onChangeText={setProfileAge}
            keyboardType="numeric"
            maxLength={3}
            placeholderTextColor="#79c7b7"
          />
          {profileError ? (
            <Text style={styles.errorText}>{profileError}</Text>
          ) : null}
          <TouchableOpacity
            onPress={handleSaveProfile}
            style={styles.button}
            disabled={loadingProfile}
            activeOpacity={0.8}
          >
            {loadingProfile ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Valider mon profil</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  </TouchableWithoutFeedback>
</Modal>

      {/* Ton contenu normal de HomeScreen */}
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 22, fontWeight: 'bold', marginBottom: 24 }}>
          Bienvenue dans Wordee ! 📚
        </Text>
        {/* ... ici ton contenu, liste des histoires, etc. */}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(44, 62, 80, 0.30)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 30,
    paddingVertical: 34,
    paddingHorizontal: 24,
    width: '88%',
    maxWidth: 370,
    alignItems: 'center',
    shadowColor: '#2a9d8f',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 32,
    elevation: 12,
    borderWidth: 1.5,
    borderColor: '#e5f6f3',
  },
  modalIconCircle: {
    backgroundColor: '#e8faf7',
    borderRadius: 42,
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#2a9d8f',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
  modalTitle: {
    fontSize: 23,
    fontWeight: '700',
    color: '#208877',
    marginBottom: 2,
    textAlign: 'center',
    fontFamily: 'System',
  },
  modalSubTitle: {
    fontSize: 15,
    color: '#557e72',
    marginBottom: 24,
    textAlign: 'center',
    fontWeight: '400',
    lineHeight: 21,
  },
  input: {
    borderWidth: 1.4,
    borderColor: '#97e4d6',
    backgroundColor: '#f9fefc',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    fontSize: 17,
    width: '100%',
    color: '#222',
    fontWeight: '500',
  },
  errorText: {
    color: '#e67e22',
    marginBottom: 10,
    textAlign: 'center',
    fontSize: 15
  },
  button: {
    backgroundColor: '#2a9d8f',
    paddingVertical: 15,
    borderRadius: 18,
    width: '100%',
    marginTop: 2,
    shadowColor: '#19ac93',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    textAlign: 'center',
    fontWeight: 'bold',
    letterSpacing: 0.2,
  },
});
