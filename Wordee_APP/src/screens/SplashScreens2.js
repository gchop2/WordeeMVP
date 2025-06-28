// src/screens/SplashScreen.js
import React from 'react';
import { View, Image, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SplashScreens2() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Remplace par ton logo si tu en as un */}
        <Image
          source={require('../../assets/loutre2.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <ActivityIndicator size="large" color="#2a9d8f" style={styles.loader} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  logo: {
    width: 120,
    height: 120
  },
  loader: {
    marginTop: 16
  }
});
