// src/screens/Librairie.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function LibrairieScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Librairie</Text>
      {/* TODO: ton UI Librairie ici */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#141414',
  },
});
