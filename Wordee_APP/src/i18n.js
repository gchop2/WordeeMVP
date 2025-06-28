// src/i18n.js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';          // <-- on utilise Expo
import AsyncStorage from '@react-native-async-storage/async-storage';

// 1. Tes traductions
const resources = {
  fr: {
    translation: {
      profile: 'Profil',
      loading: 'Chargement...',
      settings: 'Paramètres',
      edit_avatar: "Modifier l'avatar",
      parental_control: 'Contrôle parental',
      language: 'Langue',
      choose_language: 'Choisir la langue',
      cancel: 'Annuler',
      favorites: 'Favoris',
      my_favorites: 'Mes histoires favorites',
      statistics: 'Statistiques',
      stories_read: 'Histoires lues',
      games_completed: 'Jeux terminés',
      level: 'Niveau',
      xp: 'XP',
    },
  },
  en: {
    translation: {
      profile: 'Profile',
      loading: 'Loading...',
      settings: 'Settings',
      edit_avatar: 'Edit avatar',
      parental_control: 'Parental control',
      language: 'Language',
      choose_language: 'Choose language',
      cancel: 'Cancel',
      favorites: 'Favorites',
      my_favorites: 'My favorite stories',
      statistics: 'Statistics',
      stories_read: 'Stories read',
      games_completed: 'Games completed',
      level: 'Level',
      xp: 'XP',
    },
  },
};

// 2. Détection de la langue de l’appareil via Expo
const locales = Localization.getLocales();
const fallback = { languageTag: 'fr', isRTL: false };
const { languageTag } =
  Array.isArray(locales) && locales.length > 0 ? locales[0] : fallback;

// 3. Initialisation i18next
i18n
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v3',
    resources,
    lng: languageTag,
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

// 4. Fonction pour changer et mémoriser la langue
export const changeAppLanguage = async (lang) => {
  await AsyncStorage.setItem('appLanguage', lang);
  i18n.changeLanguage(lang);
};

export default i18n;
