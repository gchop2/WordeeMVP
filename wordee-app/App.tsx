import { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import AuthNavigator from './src/navigation/AuthNavigator';
import SplashScreen from './src/screens/SplashScreen';

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  const [fontsLoaded] = useFonts({
    Copyduck: require('./assets/fonts/Copyduck.ttf'),
    LexendEca: require('./assets/fonts/lexendeca.ttf'),
  });

  // Tant que les polices chargent : fond uni identique au splash (pas de texte,
  // pour éviter qu'un <Text> se "fige" sur la police de secours sur Android).
  if (!fontsLoaded) {
    return <LinearGradient colors={['#0b2d2b', '#1a6e64', '#2a9d8f']} style={{ flex: 1 }} />;
  }

  // Polices prêtes : on monte le splash animé (WORDEE s'affiche en Copyduck).
  if (!splashDone) {
    return <SplashScreen onReady={() => setSplashDone(true)} />;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
