import './src/i18n'; // initialise i18n dès le démarrage
import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { supabase } from './supabase';       // client Supabase configuré avec AsyncStorage
import AuthScreen from './src/screens/AuthScreen';
import HomeTabs from './src/navigation/AppTabs';
import SplashScreen from './src/screens/SplashScreen';
import AvatarDesigner from './src/screens/Avatar';
import BadgesScreen from './src/screens/BadgesScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [session, setSession] = useState(null);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // 1) Au démarrage, on récupère la session persistée
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      // on garde le splash pendant 800ms au lancement initial
      setTimeout(() => setShowSplash(false), 800);
    });

    // 2) On écoute les événements d'auth (connexion/déconnexion)
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') {
        // à la connexion, on réaffiche brièvement le splash
        setShowSplash(true);
        setTimeout(() => {
          setSession(session);
          setShowSplash(false);
        }, 800);
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Tant qu'on est en splash, on ne rend que lui
  if (showSplash) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {session ? (
          // Utilisateur connecté
          <>
            <Stack.Screen name="HomeTabs" component={HomeTabs} />
            <Stack.Screen name="AvatarDesigner" component={AvatarDesigner} />
            <Stack.Screen name="Badges" component={BadgesScreen} />
          </>
        ) : (
          // Non connecté
          <Stack.Screen name="Auth" component={AuthScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
