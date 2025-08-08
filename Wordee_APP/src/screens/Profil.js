// src/screens/Profil.js
import React, { useEffect, useState, useRef } from 'react';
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
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../../supabase';
import i18n from '../i18n';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient'; // Ajouter cet import

import SplashScreens2 from './SplashScreens2';

const languages = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

const PROFILE_IMAGE_KEY = 'userProfileImage';
const PROFILE_DIRECTORY = FileSystem.documentDirectory + 'profile/';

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
  
  // Nouveaux states pour la photo de profil
  const [profileImage, setProfileImage] = useState(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageLoadingInitial, setImageLoadingInitial] = useState(true);

  useEffect(() => {
    const loadLang = async () => {
      const savedLang = await AsyncStorage.getItem('appLanguage');
      if (savedLang && savedLang !== language) {
        setLanguage(savedLang);
        i18n.changeLanguage(savedLang);
      }
    };
    loadLang();
    
    // Charger la photo de profil
    loadProfileImage();
    createProfileDirectory();
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      const { data: comptes } = await supabase
        .from('Comptes')
        .select('username, xp, level, abonnement') // Ajouter abonnement
        .eq('id', currentUser.id)
        .single();
      setUser({
        username: comptes.username,
        xp: comptes.xp,
        level: comptes.level,
        abonnement: comptes.abonnement || 'gratuit', // Ajouter abonnement
      });
    };
    fetchUser();
  }, []);

  // Fonctions pour la gestion de la photo de profil
  const createProfileDirectory = async () => {
    const dirInfo = await FileSystem.getInfoAsync(PROFILE_DIRECTORY);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(PROFILE_DIRECTORY, { intermediates: true });
    }
  };

  const loadProfileImage = async () => {
    try {
      setImageLoadingInitial(true);
      const savedImagePath = await AsyncStorage.getItem(PROFILE_IMAGE_KEY);
      
      if (savedImagePath) {
        const fileInfo = await FileSystem.getInfoAsync(savedImagePath);
        if (fileInfo.exists) {
          setProfileImage(savedImagePath);
        } else {
          await AsyncStorage.removeItem(PROFILE_IMAGE_KEY);
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement de la photo de profil:', error);
    } finally {
      setImageLoadingInitial(false);
    }
  };

  const saveProfileImage = async (imageUri) => {
    try {
      const fileName = `profile_${Date.now()}.jpg`;
      const newPath = PROFILE_DIRECTORY + fileName;
      
      await FileSystem.copyAsync({
        from: imageUri,
        to: newPath,
      });
      
      const oldImagePath = await AsyncStorage.getItem(PROFILE_IMAGE_KEY);
      if (oldImagePath && oldImagePath !== newPath) {
        const oldFileInfo = await FileSystem.getInfoAsync(oldImagePath);
        if (oldFileInfo.exists) {
          await FileSystem.deleteAsync(oldImagePath);
        }
      }
      
      await AsyncStorage.setItem(PROFILE_IMAGE_KEY, newPath);
      setProfileImage(newPath);
      
      return newPath;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      throw error;
    }
  };

  const selectImage = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    Alert.alert(
      "Changer la photo de profil",
      "Choisissez une source",
      [
        {
          text: "Appareil photo",
          onPress: () => openCamera(),
        },
        {
          text: "Galerie",
          onPress: () => openGallery(),
        },
        {
          text: "Annuler",
          style: "cancel",
        },
      ]
    );
  };

  const openCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Nous avons besoin de votre permission pour accéder à l\'appareil photo.');
        return;
      }

      setImageLoading(true);
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await saveProfileImage(result.assets[0].uri);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la prise de photo.');
    } finally {
      setImageLoading(false);
    }
  };

  const openGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Nous avons besoin de votre permission pour accéder à la galerie.');
        return;
      }

      setImageLoading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await saveProfileImage(result.assets[0].uri);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la sélection de l\'image.');
    } finally {
      setImageLoading(false);
    }
  };

  // Composant pour le nom avec effet premium
  const PremiumName = ({ username, abonnement }) => {
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (abonnement?.toLowerCase() === 'premium') {
        // Animation de scintillement plus subtile
        const startShimmer = () => {
          Animated.sequence([
            Animated.timing(shimmerAnim, {
              toValue: 1,
              duration: 3000,
              useNativeDriver: false,
            }),
            Animated.timing(shimmerAnim, {
              toValue: 0,
              duration: 3000,
              useNativeDriver: false,
            }),
          ]).start(() => startShimmer());
        };

        startShimmer();
      }
    }, [abonnement, shimmerAnim]);

    if (abonnement?.toLowerCase() === 'premium') {
      const shimmerInterpolate = shimmerAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(255, 215, 0, 0.2)', 'rgba(255, 215, 0, 0.4)'],
      });

      return (
        <View style={styles.premiumNameContainer}>
          <LinearGradient
            colors={['#FFD700', '#FFA500']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.premiumGradient}
          >
            <Animated.View style={[
              styles.shimmerOverlay,
              { backgroundColor: shimmerInterpolate }
            ]} />
            <Text style={styles.premiumName}>{username}</Text>
          </LinearGradient>
        </View>
      );
    }
    
    return <Text style={styles.name}>{username}</Text>;
  };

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
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {i18n.t('profile', 'Profil')}
          </Text>
        </View>

        {/* Avatar & Name - MODIFIÉ */}
        <View style={styles.profileSection}>
          <TouchableOpacity 
            style={styles.imageContainer} 
            onPress={selectImage}
            disabled={imageLoading}
          >
            {imageLoadingInitial ? (
              <View style={styles.imagePlaceholder}>
                <ActivityIndicator size="large" color="#2a9d8f" />
              </View>
            ) : profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.logo} />
            ) : (
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logo}
              />
            )}
            
            {imageLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="small" color="#fff" />
              </View>
            )}
            
            <View style={styles.editIcon}>
              <Feather name="camera" size={16} color="#fff" />
            </View>
          </TouchableOpacity>
          
          <PremiumName username={user.username} abonnement={user.abonnement} />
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
    paddingBottom: 0
  },
  header: { alignItems: 'center', marginBottom: 24 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  profileSection: { alignItems: 'center', marginBottom: 32 },
  
  imageContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  logo: { 
    width: 200,
    height: 200,
    borderRadius: 90,
    borderWidth: 3,
    borderColor: '#2a9d8f',
  },
  imagePlaceholder: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ddd',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2a9d8f',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  
  // Styles pour le nom premium - VERSION ÉLÉGANTE
  premiumNameContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  premiumGradient: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  shimmerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
  },
  premiumName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.5,
  },
  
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
