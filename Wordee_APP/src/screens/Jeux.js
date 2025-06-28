// src/screens/Jeux.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../../supabase';

export default function JeuxScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
    navigation.reset({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Jeux</Text>
      {/* TODO: ton UI Jeux ici */}

      <View style={{ flex: 1 }} />

      {/* Bouton Déconnexion en bas */}
      <TouchableOpacity
        style={styles.disconnectButton}
        onPress={handleSignOut}
        disabled={loading}
      >
        <Text style={styles.disconnectText}>
          {loading ? <ActivityIndicator color="#fff" /> : 'Déconnexion'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    justifyContent: 'flex-start',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#141414',
    marginTop: 48,
  },
  disconnectButton: {
    backgroundColor: '#e63946',
    borderRadius: 28,
    marginTop: 32,
    alignItems: 'center',
    paddingVertical: 16,
    width: '100%',
    position: 'absolute',
    bottom: 30,
    left: 24,
    right: 24,
  },
  disconnectText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 19,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
