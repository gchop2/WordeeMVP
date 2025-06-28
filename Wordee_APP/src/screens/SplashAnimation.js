// src/screens/SplashAnimation.js
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Rive from 'rive-react-native';

export default function SplashAnimation() {
  return (
    <View style={styles.container}>
      <Rive
        // Chemin relatif depuis le dossier racine du projet (expo gère bien /assets)
        resourceName="loutre_coucou"
        resourceFolder="animations"   // <- le sous-dossier dans assets
        style={styles.rive}
        autoplay
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  rive: { width: 220, height: 220 },
});
