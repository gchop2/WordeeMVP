// src/screens/Profil.js
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
} from 'react-native';
import { Feather, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../../supabase';
import i18n from '../i18n';

import SplashScreens2 from './SplashScreens2'; //

const languages = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

function getCurrentLangLabel(language) {
  return (
    languages.find((l) => l.code === language) ||
    languages.find((l) => language.startsWith(l.code)) ||
    languages[0]
  ).label;
}

export default function ProfilScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ storiesRead: 0, gamesCompleted: 0 });
  const [showLangModal, setShowLangModal] = useState(false);
  const [language, setLanguage] = useState(i18n.language || 'fr');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadLang = async () => {
      const savedLang = await AsyncStorage.getItem('appLanguage');
      if (savedLang && savedLang !== language) {
        setLanguage(savedLang);
        i18n.changeLanguage(savedLang);
      }
    };
    loadLang();
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      const { data: comptes } = await supabase
        .from('Comptes')
        .select('username, xp, level')
        .eq('id', currentUser.id)
        .single();
      setUser({
        username: comptes.username,
        xp: comptes.xp,
        level: comptes.level,
      });
    };
    fetchUser();
  }, []);

  if (!user) {
    return <SplashScreens2 />;
  }

  const xpForNextLevel = user.level * 100;
  const xpPercent = Math.min(100, (user.xp / xpForNextLevel) * 100);

  const selectLanguage = async (code) => {
    setLanguage(code);
    i18n.changeLanguage(code);
    await AsyncStorage.setItem('appLanguage', code);
    setShowLangModal(false);
  };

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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          // { paddingBottom: insets.bottom + 18 }, // Supprimez ou commentez cette ligne
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {i18n.t('profile', 'Profil')}
          </Text>
        </View>

        {/* Avatar & Name */}
        <View style={styles.profileSection}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
          />
          <Text style={styles.name}>{user.username}</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.storiesRead}</Text>
            <Text style={styles.statLabel}>
              {i18n.t('stories_read', 'Histoires lues')}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.gamesCompleted}</Text>
            <Text style={styles.statLabel}>
              {i18n.t('games_completed', 'Jeux terminés')}
            </Text>
          </View>
        </View>

        {/* Niveau */}
        <View style={styles.levelCard}>
          <Text style={styles.levelText}>
            {i18n.t('level', 'Niveau')} {user.level}
          </Text>
          <View style={styles.xpBarBackground}>
            <View style={[styles.xpBarFill, { width: `${xpPercent}%` }]} />
          </View>
          <Text style={styles.xpText}>
            {`${user.xp} / ${xpForNextLevel} ${i18n.t('xp', 'XP')}`}
          </Text>
        </View>

        {/* Récompenses */}
        <Text style={styles.sectionTitle}>Récompenses</Text>
        <View style={styles.subMenuBlock}>
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigation.navigate('Badges')}
          >
            <FontAwesome5 name="award" size={20} color="#333" />
            <Text style={styles.listItemText}>Badges</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.listItem} onPress={() => navigation.navigate('Themes')}>
            <Feather name="layers" size={20} color="#333" />
            <Text style={styles.listItemText}>Thèmes</Text>
          </TouchableOpacity>
          {/* Progression sous-menu */}
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigation.navigate('Progression')}
          >
            <Feather name="trending-up" size={20} color="#333" />
            <Text style={styles.listItemText}>Progression</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigation.navigate('AvatarDesigner')}
          >
            <Feather name="user" size={20} color="#333" />
            <Text style={styles.listItemText}>Modifier l'avatar</Text>
          </TouchableOpacity>
        </View>

        {/* Favoris */}
        <Text style={styles.sectionTitle}>Favoris</Text>
        <View style={styles.subMenuBlock}>
          <TouchableOpacity style={styles.listItem}>
            <Feather name="bar-chart-2" size={20} color="#333" />
            <Text style={styles.listItemText}>Statistiques</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.listItem}>
            <Feather name="heart" size={20} color="#333" />
            <Text style={styles.listItemText}>Mes histoires favorites</Text>
          </TouchableOpacity>
        </View>

        {/* Paramètres */}
        <Text style={styles.sectionTitle}>Paramètres</Text>
        <View style={styles.subMenuBlock}>
          <TouchableOpacity style={styles.listItem}>
            <MaterialIcons name="settings" size={20} color="#333" />
            <Text style={styles.listItemText}>Contrôle parental et sécurité</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => setShowLangModal(true)}
          >
            <Feather name="globe" size={20} color="#333" />
            <Text style={styles.listItemText}>
              Langue : {getCurrentLangLabel(language)}
            </Text>
            <Feather name="chevron-right" size={20} color="#333" style={styles.chevron} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.listItem}>
            <Feather name="database" size={20} color="#333" />
            <Text style={styles.listItemText}>Gestion des données</Text>
          </TouchableOpacity>
        </View>

        {/* Modal Langue */}
        <Modal
          visible={showLangModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowLangModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setShowLangModal(false)}
            style={styles.modalOverlay}
          >
            <TouchableOpacity
              activeOpacity={1}
              style={styles.modalContent}
              onPress={() => {}}
            >
              <Text style={styles.modalTitle}>
                {i18n.t('choose_language', 'Choisir la langue')}
              </Text>
              <FlatList
                data={languages}
                keyExtractor={(item) => item.code}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.langOption,
                      item.code === language && { backgroundColor: '#f0f0f0' },
                    ]}
                    onPress={() => selectLanguage(item.code)}
                  >
                    <Text style={styles.langText}>{item.label}</Text>
                    {(item.code === language ||
                      language.startsWith(item.code)) && (
                      <Feather name="check" size={20} color="#2a9d8f" />
                    )}
                  </TouchableOpacity>
                )}
              />
              <SafeAreaView edges={['bottom']} style={styles.safeAreaBottom}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowLangModal(false)}
                >
                  <Text style={styles.closeText}>
                    {i18n.t('cancel', 'Annuler')}
                  </Text>
                </TouchableOpacity>
              </SafeAreaView>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Déconnexion */}
        <View style={{ height: 24 }} />
        <TouchableOpacity
          style={styles.disconnectButton}
          onPress={handleSignOut}
          disabled={loading}
        >
          <Text style={styles.disconnectText}>
            {loading ? '...' : 'Déconnexion'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF' },
  container: { 
    padding: 24, 
    paddingBottom: 0 // Assurez-vous que c'est bien 0
  },
  header: { alignItems: 'center', marginBottom: 24 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  profileSection: { alignItems: 'center', marginBottom: 32 },
  logo: { width: 100, height: 100, borderRadius: 50 },
  name: { fontSize: 24, fontWeight: '700', marginTop: 8 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  statNumber: { fontSize: 22, fontWeight: '700', color: '#141414' },
  statLabel: { fontSize: 14, fontWeight: '500', color: '#666', marginTop: 4 },
  levelCard: {
    backgroundColor: '#F9F9F9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  levelText: { fontSize: 22, fontWeight: '700', color: '#141414' },
  xpBarBackground: {
    width: '100%',
    height: 10,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginVertical: 8,
  },
  xpBarFill: { height: '100%', backgroundColor: '#2a9d8f', borderRadius: 5 },
  xpText: { fontSize: 14, fontWeight: '500', color: '#666' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#2a9d8f',
    alignSelf: 'flex-start',
    paddingBottom: 2,
  },
  subMenuBlock: {
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 5,
    marginBottom: 10,
    marginTop: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 2,
    marginBottom: 0,
  },
  listItemText: { fontSize: 16, marginLeft: 12, flex: 1 },
  chevron: { marginLeft: 8 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.23)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 12,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    minHeight: 300,
  },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  langOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 8,
  },
  langText: { fontSize: 16 },
  closeButton: { alignItems: 'center', paddingVertical: 16 },
  closeText: { fontSize: 16, color: '#2a9d8f' },
  safeAreaBottom: { backgroundColor: '#FFF' },
  disconnectButton: {
    backgroundColor: '#e63946',
    borderRadius: 22,
    alignItems: 'center',
    paddingVertical: 13,
    width: '100%',
    marginTop: 10,
    marginBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.09,
    shadowRadius: 5,
    elevation: 3,
  },
  disconnectText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 17,
    letterSpacing: 1,
  },
});
