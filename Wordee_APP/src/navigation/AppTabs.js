// src/navigation/AppTabs.js
import React, { useRef, useEffect } from 'react';
import { Animated, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import HomeStack from './HomeStack';
import JeuxScreen from '../screens/Jeux';
import LibrairieScreen from '../screens/Librairie';
import ProfilScreen from '../screens/Profil';

const Tab = createBottomTabNavigator();
const ACTIVE = '#2a9d8f';
const INACTIVE = '#141414';

function AnimatedTabIcon({ name, focused, size }) {
  const scale = useRef(new Animated.Value(focused ? 1.2 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1.2 : 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  }, [focused]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Ionicons name={name} size={size} color={focused ? ACTIVE : INACTIVE} />
    </Animated.View>
  );
}

export default function AppTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: ACTIVE,
        tabBarInactiveTintColor: INACTIVE,
        tabBarStyle: {
          height: 60 + insets.bottom,
          paddingTop: 6,
          paddingBottom: 6 + insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 13,
          marginTop: 2,
        },
        tabBarIcon: ({ focused, size }) => {
          let iconName;
          switch (route.name) {
            case 'Histoires':
              iconName = 'book-outline';
              break;
            case 'Jeux':
              iconName = 'game-controller-outline';
              break;
            case 'Librairie':
              iconName = 'bookmark-outline';
              break;
            case 'Profil':
              iconName = 'person-outline';
              break;
            default:
              iconName = 'ellipse-outline';
          }
          return (
            <AnimatedTabIcon
              name={iconName}
              focused={focused}
              size={size}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="Histoires"
        component={HomeStack}
        options={{
          tabBarLabel: 'Histoires',
        }}
      />
      <Tab.Screen
        name="Jeux"
        component={JeuxScreen}
        options={{
          tabBarLabel: 'Jeux',
        }}
      />
      <Tab.Screen
        name="Librairie"
        component={LibrairieScreen}
        options={{
          tabBarLabel: 'Librairie',
        }}
      />
      <Tab.Screen
        name="Profil"
        component={ProfilScreen}
        options={{
          tabBarLabel: 'Profil',
        }}
      />
    </Tab.Navigator>
  );
}
