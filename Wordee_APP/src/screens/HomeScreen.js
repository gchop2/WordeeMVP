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
  Button,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../supabase';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';

const { width, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HERO_RATIO = 0.55;
const HERO_VISIBLE_HEIGHT = SCREEN_HEIGHT * HERO_RATIO;
const FADE_HEIGHT = 150;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [storiesByCollection, setStoriesByCollection] = useState({});


  useEffect(() => {
    fetchLatest();
    fetchCollections();
    fetchStoriesByCollection();
  }, []);

  const onRefresh = useCallback(async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setRefreshing(true);
    await fetchLatest();
    setRefreshing(false);
  }, []);

  async function fetchLatest() {
    setLoading(true);
    const { data, error } = await supabase
      .from('Histoires')
      .select(`
        id,
        title,
        description,
        cover_file,
        min_age,
        Collections ( name )
      `)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error(error);
    } else if (data.length) {
      const s = data[0];
      const { data: urlData } = await supabase
        .storage.from('covers')
        .createSignedUrl(s.cover_file, 3600);
      setStory({
        id: s.id,
        title: s.title,
        description: s.description,
        imageUrl: urlData.signedUrl,
        collectionName: s.Collections.name,
        minAge: s.min_age,
      });
    }
    setLoading(false);
  }

  async function fetchCollections() {
    const { data, error } = await supabase
      .from('Collections')
      .select('id, name, couverture, Description');
    if (!error && data) {
      const collectionsWithUrls = await Promise.all(
        data.map(async (col) => {
          let signedUrl = null;
          if (col.couverture) {
            const { data: urlData } = await supabase
              .storage.from('covers')
              .createSignedUrl(col.couverture, 3600);
            signedUrl = urlData?.signedUrl || null;
          }
          return { ...col, signedUrl };
        })
      );
      setCollections(collectionsWithUrls);
    }
  }

  async function fetchStoriesByCollection() {
    const { data, error } = await supabase
      .from('Histoires')
      .select(`
        id,
        title,
        description,
        cover_file,
        min_age,
        collection_id,
        Collections ( id, name )
      `);

    if (!error && data) {
      // Regroupe les histoires par nom de collection
      const grouped = {};
      for (const story of data) {
        const colName = story.Collections?.name || 'Autres';
        if (!grouped[colName]) grouped[colName] = [];
        // Récupère l'URL de la couverture
        let imageUrl = null;
        if (story.cover_file) {
          const { data: urlData } = await supabase
            .storage.from('covers')
            .createSignedUrl(story.cover_file, 3600);
          imageUrl = urlData?.signedUrl || null;
        }
        grouped[colName].push({ ...story, imageUrl });
      }
      setStoriesByCollection(grouped);
    }
  }

  const handleCollectionPress = async (collection) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedCollection(collection);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered} edges={['bottom','left','right']}>
        <ActivityIndicator size="large" color="#ff9800" />
      </SafeAreaView>
    );
  }

  if (!story) {
    return (
      <SafeAreaView style={styles.centered} edges={['bottom','left','right']}>
        <Text>Aucune histoire disponible.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom','left','right']}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#e65100']} />
        }
      >
        {refreshing && (
          <View style={styles.refreshIndicator}>
            <ActivityIndicator size="small" color="#e65100" />
          </View>
        )}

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
                {col.signedUrl ? (
                  <Image
                    source={{ uri: col.signedUrl }}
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

        {/* ...après la section Nos collections... */}
        {Object.keys(storiesByCollection).map((colName, idx) => (
          <View key={colName} style={{ marginBottom: 24 }}>
            <Text
              style={[
                styles.sectionTitle,
                {
                  borderBottomColor: idx % 2 === 0 ? '#ff9800' : '#2a9d8f', // commence par orange, puis bleu, puis orange, etc.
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
                  onPress={() => {/* action pour ouvrir l’histoire */}}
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
        {/* <View style={styles.sectionDivider} /> */}
      </ScrollView>

      {selectedCollection && (
        <Modal
          key={selectedCollection.id} // <-- Ajout de la clé unique
          transparent
          animationType="fade"
          visible={true}
          onRequestClose={() => setSelectedCollection(null)}
        >
          <View style={styles.modalContainer}>
            <BlurView intensity={50} tint="light" style={StyleSheet.absoluteFill} />
            <View style={styles.modalView}>
              {selectedCollection.signedUrl && (
                <Image source={{ uri: selectedCollection.signedUrl }} style={styles.modalImage} />
              )}
              <Text style={styles.modalTitle}>{selectedCollection.name}</Text>
              <Text style={styles.modalDesc}>{selectedCollection.Description}</Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity style={[styles.modalButton, styles.secondaryButton]} onPress={() => setSelectedCollection(null)}>
                  <Text style={styles.secondaryButtonText}>Retour</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, styles.primaryButton]} onPress={() => { /* navigate or action */ }}>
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
            colors={[ 'black', 'black', 'transparent' ]}
            locations={[ 0, 0.5, 1 ]}
            style={styles.masked}
          />
        }
      >
        <Image source={{ uri: story.imageUrl }} style={styles.heroImage} />
      </MaskedView>

      <LinearGradient
        colors={[ 'transparent', 'rgba(0,0,0,0.3)', '#fff' ]}
        locations={[ 0, 0.7, 1 ]}
        style={styles.fadeOverlay}
      />

      <View style={[ styles.titleContainer, { bottom: FADE_HEIGHT * 0.3 } ]}>
        <Text style={styles.heroTitle}>{story.title}</Text>
        <Text style={styles.metaText}>
          {story.collectionName} • {story.minAge}+
        </Text>
        <Text style={styles.descText} numberOfLines={2}>
          {story.description}
        </Text>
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
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  modalView: {
    width: '80%', // plus large
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 32, // coins plus arrondis
    paddingTop: 0,
    paddingBottom: 48, // plus d'espace en bas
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
    width: '124%', // Dépasse la bulle pour donner un effet plus grand
    height: 450,   // Plus haute qu'avant
    alignSelf: 'center',
    marginLeft: '0%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    marginBottom: 18,
    resizeMode: 'cover',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#2a9d8f',
    textAlign: 'center',
    letterSpacing: 0.7,
    textShadowColor: 'rgba(42,157,143,0.08)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  modalDesc: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 22,
    color: '#444',
    lineHeight: 24,
    paddingHorizontal: 6,
    // fontStyle: 'italic', // <-- supprime ou commente cette ligne pour enlever l'italique
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginTop: 8,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    borderRadius: 22,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center', // Ajouté pour centrer verticalement
  },
  primaryButton: {
    backgroundColor: '#2a9d8f',
    // marginRight: 6, // Supprimé pour éviter le décalage
    shadowColor: '#2a9d8f',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.5,
    textAlign: 'center', // Ajouté
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#2a9d8f',
    // marginLeft: 6, // Supprimé pour éviter le décalage
  },
  secondaryButtonText: {
    color: '#2a9d8f',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.5,
    textAlign: 'center', // Ajouté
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
    color: '#222', // noir
    textAlign: 'center',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 16,
    marginHorizontal: 12,
  },
});