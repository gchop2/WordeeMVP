import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../supabase';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';

const { width, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HERO_RATIO = 0.602; // Augmenté de 0.55 à 0.56 pour +5px environ
const HERO_VISIBLE_HEIGHT = SCREEN_HEIGHT * HERO_RATIO;
const FADE_HEIGHT = 150;

// Configuration du serveur d'images local
const LOCAL_IMAGE_SERVER = 'http://192.168.1.80:8000';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [storiesByCollection, setStoriesByCollection] = useState({});
  const [modalVisible, setModalVisible] = useState(false); // Nouvel état pour contrôler la visibilité
  const [modalKey, setModalKey] = useState(0);

  // Fonction pour construire l'URL locale des images
  function getLocalImageUrl(fileName, type = 'histoires') {
  if (!fileName) return null;

  return `http://192.168.1.80:8000/${type}/${fileName}`;
}


  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      await Promise.all([
        fetchLatest(),
        fetchCollections(),
        fetchStoriesByCollection(),
      ]);
      setLoading(false);
    };
    fetchAll();
  }, []);

  const onRefresh = useCallback(async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setRefreshing(true);
    
    try {
      // Rafraîchir TOUTES les données
      await Promise.all([
        fetchLatest(),
        fetchCollections(),
        fetchStoriesByCollection(),
      ]);
    } catch (error) {
      console.error('Erreur lors du rafraîchissement:', error);
    }
    
    setRefreshing(false);
  }, []);

  async function fetchLatest() {
    const { data, error } = await supabase
      .from('Histoires')
      .select(`id, title, description, cover_file, min_age, Collections ( name )`)
      .order('created_at', { ascending: false })
      .limit(1);

    if (!error && data?.length) {
      const s = data[0];
      setStory({
        id: s.id,
        title: s.title,
        description: s.description,
        imageUrl: getLocalImageUrl(s.cover_file, 'histoires'),
        collectionName: s.Collections.name,
        minAge: s.min_age,
      });
    }
  }

  async function fetchCollections() {
    const { data, error } = await supabase
      .from('Collections')
      .select('id, name, couverture, Description');

    if (!error && data) {
      const collectionsWithUrls = data.map((col) => ({
        ...col,
        imageUrl: getLocalImageUrl(col.couverture, 'collections')
      }));
      setCollections(collectionsWithUrls);
    }
  }

  async function fetchStoriesByCollection() {
    const { data, error } = await supabase
      .from('Histoires')
      .select(`id, title, description, cover_file, min_age, collection_id, Collections ( id, name )`);

    if (!error && data) {
      const grouped = {};
      for (const story of data) {
        const colName = story.Collections?.name || 'Autres';
        if (!grouped[colName]) grouped[colName] = [];
        grouped[colName].push({
          ...story,
          imageUrl: getLocalImageUrl(story.cover_file, 'histoires')
        });
      }
      setStoriesByCollection(grouped);
    }
  }

  const handleCollectionPress = async (collection) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Si un modal est déjà ouvert, le fermer d'abord
    if (modalVisible) {
      setModalVisible(false);
      await new Promise(resolve => setTimeout(resolve, 300)); // Attendre la fermeture
    }
    
    setSelectedCollection(collection);
    setModalKey(prev => prev + 1);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false); // Fermer d'abord visuellement
    
    // Nettoyer l'état après l'animation de fermeture
    setTimeout(() => {
      setSelectedCollection(null);
      setModalKey(prev => prev + 1);
    }, 300); // Délai correspondant à l'animation fade
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered} edges={['bottom', 'left', 'right']}>
        <ActivityIndicator size="large" color="#ff9800" />
      </SafeAreaView>
    );
  }

  if (!story) {
    return (
      <SafeAreaView style={styles.centered} edges={['bottom', 'left', 'right']}>
        <Text>Aucune histoire disponible.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      {/* Indicateur visuel de rafraîchissement FIXE en haut, sous la safe area */}
      {refreshing && (
        <View style={[styles.refreshingIndicator, { paddingTop: insets.top + 40 }]}>
          <ActivityIndicator size="small" color="#ff9800" />
          <Text style={styles.refreshingText}>Actualisation en cours...</Text>
        </View>
      )}

      <ScrollView
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={['#ff9800', '#2a9d8f']} // Couleurs Android
            tintColor="#ff9800" // Couleur iOS
            title="Actualisation..." // Texte iOS
            titleColor="#666" // Couleur du texte iOS
            progressBackgroundColor="#fff" // Fond Android
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: refreshing ? 90 : 0 }} // Augmenté de 80 à 90
      >
        <View style={{ width, height: HERO_VISIBLE_HEIGHT + insets.top, overflow: 'hidden' }}>
          <HeroSlide story={story} />
        </View>

        <Text style={styles.sectionTitle}>Nos collections</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.collectionsRow}
        >
          {collections.map((col) => (
            <View key={col.id} style={styles.collectionItem}>
              <TouchableOpacity onPress={() => handleCollectionPress(col)}>
                {col.imageUrl ? (
                  <Image 
                    source={{ uri: col.imageUrl }} 
                    style={styles.collectionImage}
                  />
                ) : (
                  <View style={[styles.collectionImage, { backgroundColor: '#eee', justifyContent: 'center', alignItems: 'center' }]}>
                    <Text style={{ color: '#bbb', fontSize: 24 }}>?</Text>
                  </View>
                )}
              </TouchableOpacity>
              <Text style={styles.collectionName}>{col.name}</Text>
            </View>
          ))}
        </ScrollView>

        {Object.keys(storiesByCollection).map((colName, idx) => (
          <View key={colName} style={{ marginBottom: 24 }}>
            <Text
              style={[
                styles.sectionTitle,
                {
                  borderBottomColor: idx % 2 === 0 ? '#ff9800' : '#2a9d8f',
                },
              ]}
            >
              {colName}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.storiesRow}
            >
              {storiesByCollection[colName].map((story) => (
                <TouchableOpacity
                  key={story.id}
                  style={styles.storyCardRect}
                  onPress={() => {}}
                >
                  <Image
                    source={{ uri: story.imageUrl }}
                    style={styles.storyCardRectImage}
                  />
                  <Text style={styles.storyCardRectTitle} numberOfLines={2}>{story.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ))}
      </ScrollView>

      {selectedCollection && (
        <Modal
          key={modalKey}
          transparent
          animationType="fade"
          visible={modalVisible} // Utiliser le nouvel état
          onRequestClose={closeModal}
        >
          <View style={styles.modalContainer}>
            <BlurView intensity={50} tint="light" style={StyleSheet.absoluteFill} />
            <View style={styles.modalView}>
              {selectedCollection.imageUrl && (
                <Image 
                  source={{ uri: selectedCollection.imageUrl }} 
                  style={styles.modalImage}
                />
              )}
              <Text style={styles.modalTitle}>{selectedCollection.name}</Text>
              <Text style={styles.modalDesc}>{selectedCollection.Description}</Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.secondaryButton]}
                  onPress={closeModal}
                >
                  <Text style={styles.secondaryButtonText}>Retour</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.primaryButton]}
                  onPress={() => {
                    closeModal();
                  }}
                >
                  <Text style={styles.primaryButtonText}>Découvrir</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

function HeroSlide({ story }) {
  return (
    <View style={styles.heroInner}>
      <Image 
        source={{ uri: story.imageUrl }} 
        style={styles.heroImage} 
        blurRadius={25}
      />

      <MaskedView
        style={styles.masked}
        maskElement={
          <LinearGradient
            colors={['black', 'black', 'transparent']}
            locations={[0, 0.5, 1]}
            style={styles.masked}
          />
        }
      >
        <Image 
          source={{ uri: story.imageUrl }} 
          style={styles.heroImage}
        />
      </MaskedView>

      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.3)', '#fff']}
        locations={[0, 0.7, 1]}
        style={styles.fadeOverlay}
      />

      <View style={[styles.titleContainer, { bottom: FADE_HEIGHT * 0.3 }]}>
        <Text style={styles.heroTitle}>{story.title}</Text>
        <Text style={styles.metaText}>
          {story.collectionName} • {story.minAge}+
        </Text>
        <Text style={styles.descText} numberOfLines={2}>{story.description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff' 
  },
  centered: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  heroInner: { 
    width: '100%', 
    height: '100%' 
  },
  heroImage: { 
    width: '100%', 
    height: '100%' 
  },
  masked: { 
    position: 'absolute', 
    top: 0, 
    left: 0, 
    right: 0, 
    bottom: 0 
  },
  fadeOverlay: {
    position: 'absolute', 
    bottom: 0, 
    left: 0, 
    right: 0, 
    height: FADE_HEIGHT + 50,
  },
  titleContainer: {
    position: 'absolute',
    left: 16,
    width: width * 0.82,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  metaText: {
    fontSize: 17,
    color: '#ff9800',
    marginBottom: 6,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  descText: {
    fontSize: 15,
    color: '#fff',
    lineHeight: 21,
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 6,
    marginLeft: 18,
    color: '#222',
    borderBottomWidth: 3,
    borderBottomColor: '#2a9d8f',
    alignSelf: 'flex-start',
    paddingBottom: 2,
    fontFamily: 'Baloo2-Bold',
  },
  collectionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    marginBottom: 18,
    marginTop: 8,
  },
  collectionItem: {
    alignItems: 'center',
    marginRight: 18,
    width: 90,
  },
  collectionImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#eee',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#2a9d8f',
  },
  collectionName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#222',
    textAlign: 'center',
  },
  refreshIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 152, 0, 0.05)',
    marginBottom: 5,
  },
  refreshingIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15, // Augmenté de 12 à 15 pour plus de hauteur
    backgroundColor: 'rgba(255, 152, 0, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 152, 0, 0.3)',
    zIndex: 1000,
    shadowColor: '#ff9800',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  refreshingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#fff', // Texte blanc pour contraster
    fontWeight: '600',
  },
  
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  modalView: {
    width: '80%',
    height: 640, // Augmenté de 580 à 620 (+40px)
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 32,
    paddingTop: 0,
    paddingBottom: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#2a9d8f',
    shadowColor: '#2a9d8f',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.23,
    shadowRadius: 28,
    elevation: 22,
    overflow: 'hidden',
  },
  modalImage: {
    width: '124%',
    height: 335, // Hauteur fixe pour l'image
    alignSelf: 'center',
    marginLeft: '0%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    marginBottom: 20,
    resizeMode: 'cover',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 1, // Réduit de 10 à 5 (5px de moins)
    color: '#2a9d8f',
    textAlign: 'center',
    letterSpacing: 0.7,
    textShadowColor: 'rgba(42,157,143,0.08)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
    height: 55, // Réduit de 60 à 55 (5px de moins)
  },
  modalDesc: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#444',
    lineHeight: 24,
    paddingHorizontal: 6,
    height: 140,
    overflow: 'hidden',
  },
  
  modalButtons: {
    flexDirection: 'row',
    paddingVertical: 13,
    marginTop: 3,
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    position: 'absolute', // Position absolue pour fixer les boutons en bas
    bottom: 28, // Distance du bas du modal
  },
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    minWidth: 100,
  },
  primaryButton: {
    backgroundColor: '#2a9d8f',
    shadowColor: '#2a9d8f',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#2a9d8f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#2a9d8f',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  storiesRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  storyCardRect: {
    width: 140,
    marginRight: 16,
    alignItems: 'center',
  },
  storyCardRectImage: {
    width: 140,
    height: 90,
    borderRadius: 16,
    backgroundColor: '#eee',
    marginBottom: 8,
    resizeMode: 'cover',
  },
  storyCardRectTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222',
    textAlign: 'center',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 16,
    marginHorizontal: 12,
  },
  imagePlaceholder: {
    position: 'absolute',
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  imageError: {
    backgroundColor: '#ffebee',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 20,
    color: '#f44336',
  },
});