// src/screens/BadgesScreen.js
import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Platform,
  StatusBar,
  TextInput,
  Modal,
  Animated,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../supabase';
import SplashScreens2 from './SplashScreens2';
import i18n from '../i18n';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');
const CARD_SPACING = 16;
const NUM_COLUMNS = 3;
const CARD_SIZE = (width - CARD_SPACING * (NUM_COLUMNS + 1)) / NUM_COLUMNS;
const PRIMARY_COLOR = '#2a9d8f';

// Définition des niveaux de rareté avec icônes et couleurs classiques de jeux
const RARITIES = [
  { key: null, label: 'Tous', icon: 'albums', color: PRIMARY_COLOR }, // même couleur que "Fermer"
  { key: 'commun', label: 'Commun', icon: 'leaf', color: '#219653' }, // vert foncé
  { key: 'rare', label: 'Rare', icon: 'sparkles', color: '#2366b8' }, // bleu foncé
  { key: 'epique', label: 'Épique', icon: 'diamond', color: '#7c3aed' }, // violet foncé
  { key: 'legendary', label: 'Légendaire', icon: 'trophy', color: '#b68900' }, // or foncé
  { key: 'astronomique', label: 'Astronomique', icon: 'rocket', color: '#c0392b' }, // rouge foncé
];

export default function BadgesScreen({ navigation }) {
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [filterRarity, setFilterRarity] = useState(null);
  const [sortOrder, setSortOrder] = useState('recent');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState(null);
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Animation à l'ouverture/fermeture du sous-menu
  useEffect(() => {
    if (filterModalVisible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          friction: 7,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.8);
      opacityAnim.setValue(0);
    }
  }, [filterModalVisible]);

  useEffect(() => {
    async function loadBadges() {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) { setLoading(false); return; }
      const userId = user.id;
      const { data, error } = await supabase
        .from('user_badges')
        .select('earned_at, badges ( id, title, icon_url, rarete, description )') // <-- Ajoute description ici
        .eq('user_id', userId)
        .order('earned_at', { ascending: false });
      if (!error && data) {
        setBadges(data.map(item => ({
          id: item.badges.id,
          title: item.badges.title,
          icon: item.badges.icon_url,
          rarity: item.badges.rarete,
          description: item.badges.description, // <-- Ajoute la description ici
          date: item.earned_at, // <-- Date d'obtention
        })));
      }
      setLoading(false);
    }
    loadBadges();
  }, []);

  const filtered = useMemo(() => {
    return badges
      .filter(b => !filterRarity || b.rarity === filterRarity)
      .filter(b => b.title.toLowerCase().includes(search.toLowerCase()));
  }, [badges, filterRarity, search]);

  const sorted = useMemo(() => {
    return filtered.slice().sort((a, b) => (
      sortOrder === 'recent'
        ? new Date(b.date) - new Date(a.date)
        : new Date(a.date) - new Date(b.date)
    ));
  }, [filtered, sortOrder]);

  // Fermer la barre de recherche quand le clavier se ferme
  useEffect(() => {
    const hide = Keyboard.addListener('keyboardDidHide', () => setShowSearch(false));
    return () => hide.remove();
  }, []);

  if (loading) return <SplashScreens2 />;

  // Modifie renderBadge pour ouvrir la bulle au clic
  const renderBadge = ({ item }) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={() => setSelectedBadge(item)}>
      {item.icon
        ? <Image source={{ uri: item.icon }} style={styles.icon} />
        : <View style={styles.placeholder} />
      }
      <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{i18n.t('badges', 'Mon Carnet')}</Text>
        <View style={styles.countBadge}><Text style={styles.countText}>{badges.length}</Text></View>
        <TouchableOpacity onPress={() => setShowSearch(prev => !prev)} style={styles.searchToggle}>
          <Ionicons name="search" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {showSearch && (
        <View style={[styles.searchBarWrapper, { alignSelf: 'center', width: '80%' }]}>
          <Ionicons name="search" size={20} color={PRIMARY_COLOR} style={{ marginLeft: 10 }} />
          <TextInput
            style={styles.searchInput}
            placeholder={i18n.t('search', 'Recherche')}
            placeholderTextColor="#b0b0b0"
            value={search}
            onChangeText={setSearch}
            autoFocus
            underlineColorAndroid="transparent"
            selectionColor={PRIMARY_COLOR}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color="#b0b0b0" />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Ligne filtre + tri */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: CARD_SPACING,
          paddingHorizontal: 16, // Plus d'espace sur les bords
        }}
      >
        {/* Filtre rareté par icônes */}
        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#fdf8f0',
            borderRadius: 8,
            padding: 6,
            marginLeft: 0,
          }}
          onPress={() => setFilterModalVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons
            name="filter"
            size={20}
            color={
              filterRarity
                ? RARITIES.find(r => r.key === filterRarity)?.color || PRIMARY_COLOR
                : PRIMARY_COLOR
            }
          />
          <Text
            style={{
              color: filterRarity
                ? RARITIES.find(r => r.key === filterRarity)?.color || PRIMARY_COLOR
                : PRIMARY_COLOR,
              marginLeft: 6,
              fontWeight: '600',
            }}
          >
            {filterRarity
              ? RARITIES.find(r => r.key === filterRarity)?.label
              : 'Filtrer'}
          </Text>
        </TouchableOpacity>

        {/* Tri */}
        <TouchableOpacity
          onPress={() => setSortOrder(prev => prev === 'recent' ? 'oldest' : 'recent')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginRight: 0,
          }}
        >
          <Ionicons
            name={sortOrder === 'recent' ? 'time' : 'time-outline'}
            size={20}
            color={PRIMARY_COLOR}
          />
          <Text style={{ color: PRIMARY_COLOR, marginLeft: 6, fontWeight: '600' }}>
            {sortOrder === 'recent' ? 'Les + récents' : 'Les + anciens'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal de filtre */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <BlurView
            intensity={20}
            tint="light"
            style={{
              ...StyleSheet.absoluteFillObject,
              zIndex: 0,
            }}
          />
          <Animated.View style={{
            backgroundColor: '#fdf8f0',
            borderRadius: 16,
            padding: 24,
            width: '80%',
            alignItems: 'center',
            borderWidth: 0.5,
            borderColor: '#2eb0a7',
            shadowColor: '#2eb0a7',
            shadowOpacity: 0.55,
            shadowRadius: 150,
            elevation: 4,
            zIndex: 1,
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          }}>
            <Text style={{ fontWeight: '700', fontSize: 16, marginBottom: 16, color: PRIMARY_COLOR }}>
              Filtrer par rareté
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
              {RARITIES.map(r => (
                <TouchableOpacity
                  key={r.key || 'all'}
                  style={[
                    { alignItems: 'center', margin: 8, padding: 8, borderRadius: 8 },
                    filterRarity === r.key && { backgroundColor: r.color }
                  ]}
                  onPress={() => {
                    setFilterRarity(r.key);
                    setFilterModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={r.icon}
                    size={28}
                    color={filterRarity === r.key ? '#fff' : r.color}
                  />
                  <Text style={[
                    { fontSize: 12, marginTop: 4, color: r.color },
                    filterRarity === r.key && { color: '#fff' }
                  ]}>{r.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setFilterModalVisible(false)}
              style={{ marginTop: 16, padding: 8 }}
            >
              <Text style={{ color: PRIMARY_COLOR, fontWeight: '600' }}>Fermer</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      {/* Modal d'affichage du badge sélectionné */}
      <Modal
        visible={!!selectedBadge}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedBadge(null)}
      >
        <TouchableOpacity
          style={styles.badgeModalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedBadge(null)}
        >
          {/* Affiche le contenu seulement si selectedBadge existe */}
          {selectedBadge && (
            <View style={styles.badgeModalContent}>
              {selectedBadge.icon
                ? <Image source={{ uri: selectedBadge.icon }} style={styles.badgeModalIcon} />
                : <View style={styles.badgeModalPlaceholder} />
              }
              <Text style={styles.badgeModalTitle}>{selectedBadge.title}</Text>
              <Text style={styles.badgeModalDesc}>
                {selectedBadge.description || "Pas de description disponible."}
              </Text>
              <Text style={styles.badgeModalDate}>
                {selectedBadge.date ? `Obtenu le ${new Date(selectedBadge.date).toLocaleDateString()}` : ''}
              </Text>
              <TouchableOpacity onPress={() => setSelectedBadge(null)} style={styles.badgeModalClose}>
                <Ionicons name="close" size={28} color={PRIMARY_COLOR} />
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>
      </Modal>

      <FlatList
        data={sorted}
        keyExtractor={item => item.id}
        renderItem={renderBadge}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdf8f0', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + CARD_SPACING : CARD_SPACING, paddingHorizontal: CARD_SPACING },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: PRIMARY_COLOR, borderRadius: 12, padding: 12, marginBottom: CARD_SPACING },
  backButton: { padding: 4, marginRight: 8 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#fff' },
  countBadge: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2, marginRight: 12 },
  countText: { fontSize: 12, fontWeight: '700', color: PRIMARY_COLOR },
  searchToggle: { padding: 4 },
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: CARD_SPACING,
    shadowColor: '#2eb0a7',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    color: '#222',
  },
  clearButton: {
    padding: 4,
    marginRight: 4,
  },
  rarityRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: CARD_SPACING },
  rarityButton: { alignItems: 'center' },
  rarityButtonActive: { backgroundColor: PRIMARY_COLOR, borderRadius: 8, padding: 4 },
  rarityLabel: { fontSize: 10, color: PRIMARY_COLOR, marginTop: 2 },
  rarityLabelActive: { color: '#fff' },
  sortRow: { alignItems: 'flex-end', marginBottom: CARD_SPACING },
  sortText: { fontSize: 12, color: PRIMARY_COLOR, marginTop: 4 },
  list: { paddingBottom: CARD_SPACING },
  card: { width: CARD_SIZE, alignItems: 'center', margin: CARD_SPACING / 2 },
  icon: { width: CARD_SIZE * 0.8, height: CARD_SIZE * 0.8, borderRadius: (CARD_SIZE * 0.8) / 2, backgroundColor: '#fff', marginBottom: 8 },
  placeholder: { width: CARD_SIZE * 0.8, height: CARD_SIZE * 0.8, borderRadius: (CARD_SIZE * 0.8) / 2, backgroundColor: '#eee', marginBottom: 8 },
  cardTitle: { fontSize: 12, fontWeight: '600', textAlign: 'center', color: '#333' },
  badgeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeModalContent: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    width: '80%',
    shadowColor: '#000',
    shadowOpacity: 0.13,
    shadowRadius: 16,
    elevation: 8,
    position: 'absolute',
    top: '30%',
    left: '10%',
  },
  badgeModalIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 16,
    backgroundColor: '#fdf8f0',
  },
  badgeModalPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 16,
    backgroundColor: '#eee',
  },
  badgeModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: PRIMARY_COLOR,
    marginBottom: 8,
    textAlign: 'center',
  },
  badgeModalDesc: {
    fontSize: 14,
    color: '#444',
    marginBottom: 12,
    textAlign: 'center',
  },
  badgeModalDate: {
    fontSize: 13,
    color: '#888',
    marginBottom: 10,
    textAlign: 'center',
  },
  badgeModalClose: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 6,
  },
});
