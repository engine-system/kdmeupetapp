import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/services/api';

const { width } = Dimensions.get('window');
const CARD_W = (width - 16 * 2 - 12) / 2;

const FILTROS = ['Todos', 'Cachorro', 'Gato', 'Pássaro', 'Coelho', 'Outro'] as const;
type Filtro = (typeof FILTROS)[number];

interface Pet {
  _id: string;
  nome?: string;
  especie: string;
  raca?: string;
  porte?: string;
  sexo?: string;
  castrado?: boolean;
  enderecoLabel?: string;
  fotos: string[];
  createdAt: string;
}

function PetCard({ pet }: { pet: Pet }) {
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.88}
      onPress={() => router.push(`/pet/${pet._id}` as any)}
    >
      {pet.fotos?.[0] ? (
        <Image source={{ uri: pet.fotos[0] }} style={styles.cardPhoto} />
      ) : (
        <View style={styles.cardPhotoPlaceholder}>
          <Ionicons name="paw-outline" size={32} color="#CCCCCC" />
        </View>
      )}

      <View style={styles.cardBody}>
        <Text style={styles.cardNome} numberOfLines={1}>{pet.nome ?? 'Sem nome'}</Text>
        <Text style={styles.cardEspecie} numberOfLines={1}>
          {pet.especie}{pet.raca ? ` · ${pet.raca}` : ''}
        </Text>

        <View style={styles.cardTags}>
          {pet.porte && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>{pet.porte}</Text>
            </View>
          )}
          {pet.sexo && pet.sexo !== 'Não sei' && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>{pet.sexo}</Text>
            </View>
          )}
          {pet.castrado && (
            <View style={[styles.tag, styles.tagGreen]}>
              <Text style={[styles.tagText, styles.tagTextGreen]}>Castrado</Text>
            </View>
          )}
        </View>

        {pet.enderecoLabel && (
          <View style={styles.cardLocal}>
            <Ionicons name="location-outline" size={11} color="#AAAAAA" />
            <Text style={styles.cardLocalText} numberOfLines={1}>{pet.enderecoLabel}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function usePetAdocao(filtro: Filtro, coords: { lat: number; lng: number } | null, ready: boolean) {
  const [pets, setPets] = useState<Pet[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const loadingRef = useRef(false);
  const coordsRef = useRef(coords);
  coordsRef.current = coords;

  async function fetchPets(p: number, reset = false) {
    if (loadingRef.current) return;
    loadingRef.current = true;
    if (p === 1) setLoading(true);
    try {
      const pos = coordsRef.current;
      let path = `/pets?tipo=adocao&page=${p}&limit=10`;
      if (filtro !== 'Todos') path += `&especie=${encodeURIComponent(filtro)}`;
      if (pos) path += `&lat=${pos.lat}&lng=${pos.lng}`;
      const { response, data } = await apiFetch(path);
      if (!response.ok) return;
      setPets((prev) => (p === 1 || reset ? data.pets : [...prev, ...data.pets]));
      setHasMore(data.hasMore);
      setPage(p);
    } finally {
      loadingRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!ready) return;
    fetchPets(1, true);
  }, [ready, coords, filtro]);

  function loadMore() {
    if (!hasMore || loadingRef.current) return;
    fetchPets(page + 1);
  }

  const refresh = useCallback(() => {
    setRefreshing(true);
    fetchPets(1, true);
  }, [filtro]);

  return { pets, loading, refreshing, hasMore, loadMore, refresh };
}

export default function QueroAdotar() {
  const [checkingTriagem, setCheckingTriagem] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>('Todos');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [coordsReady, setCoordsReady] = useState(false);

  const { pets, loading, refreshing, hasMore, loadMore, refresh } = usePetAdocao(filtro, coords, coordsReady && !checkingTriagem);

  // Verifica se o usuário já respondeu a triagem
  useEffect(() => {
    (async () => {
      const { response } = await apiFetch('/triagem/minha');
      if (response.status === 404) {
        router.replace('/triagem?redirect=/quero-adotar' as any);
        return;
      }
      setCheckingTriagem(false);
    })();
  }, []);

  useEffect(() => {
    if (checkingTriagem) return;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      }
      setCoordsReady(true);
    })();
  }, [checkingTriagem]);

  if (checkingTriagem) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#E85D24" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  const ListHeader = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filtrosRow}
    >
      {FILTROS.map((f) => (
        <TouchableOpacity
          key={f}
          style={[styles.filtroChip, filtro === f && styles.filtroChipActive]}
          onPress={() => setFiltro(f)}
          activeOpacity={0.75}
        >
          <Text style={[styles.filtroText, filtro === f && styles.filtroTextActive]}>{f}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safe}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>Quero adotar</Text>
        <TouchableOpacity
          style={styles.triagemBtn}
          onPress={() => router.push('/triagem' as any)}
          activeOpacity={0.8}
        >
          <Ionicons name="document-text-outline" size={15} color="#E85D24" />
          <Text style={styles.triagemBtnText}>Triagem</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        key={filtro}
        data={pets}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <PetCard pet={item} />}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#E85D24" />
        }
        ListFooterComponent={
          loading ? (
            <ActivityIndicator color="#E85D24" style={{ marginVertical: 24 }} />
          ) : !hasMore && pets.length > 0 ? (
            <Text style={styles.endText}>Você viu todos os pets disponíveis</Text>
          ) : null
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="heart-outline" size={44} color="#DDDDDD" />
              <Text style={styles.emptyTitle}>Nenhum pet disponível</Text>
              <Text style={styles.emptyText}>
                {filtro === 'Todos'
                  ? 'Ainda não há pets para adoção na sua região.'
                  : `Nenhum ${filtro.toLowerCase()} disponível para adoção.`}
              </Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F7F7' },

  topbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center',
  },
  topbarTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  triagemBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 7,
    borderRadius: 10, backgroundColor: '#FFF5F2',
  },
  triagemBtnText: { fontSize: 12, fontWeight: '600', color: '#E85D24' },

  filtrosRow: {
    paddingHorizontal: 16, paddingVertical: 14, gap: 8,
  },
  filtroChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E8E8E8',
  },
  filtroChipActive: { backgroundColor: '#E85D24', borderColor: '#E85D24' },
  filtroText: { fontSize: 13, fontWeight: '600', color: '#888888' },
  filtroTextActive: { color: '#FFFFFF' },

  listContent: { paddingHorizontal: 16, paddingBottom: 32 },
  row: { gap: 12, marginBottom: 12 },

  card: {
    width: CARD_W, backgroundColor: '#FFFFFF', borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
  },
  cardPhoto: { width: '100%', height: CARD_W, resizeMode: 'cover' },
  cardPhotoPlaceholder: {
    width: '100%', height: CARD_W, backgroundColor: '#F5F5F5',
    alignItems: 'center', justifyContent: 'center',
  },
  cardBody: { padding: 12, gap: 4 },
  cardNome: { fontSize: 14, fontWeight: '700', color: '#1A1A1A' },
  cardEspecie: { fontSize: 12, color: '#888888' },

  cardTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  tag: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  tagText: { fontSize: 10, color: '#666666', fontWeight: '500' },
  tagGreen: { backgroundColor: '#E8F5E9' },
  tagTextGreen: { color: '#388E3C' },

  cardLocal: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  cardLocalText: { fontSize: 11, color: '#AAAAAA', flex: 1 },

  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#CCCCCC' },
  emptyText: { fontSize: 13, color: '#CCCCCC', textAlign: 'center', paddingHorizontal: 32, lineHeight: 19 },
  endText: { textAlign: 'center', fontSize: 13, color: '#CCCCCC', marginVertical: 20 },
});
