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
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/services/api';

const { width } = Dimensions.get('window');

type TabTipo = 'perdido' | 'achado';

interface Pet {
  _id: string;
  nome?: string;
  especie: string;
  cor?: string;
  enderecoLabel?: string;
  fotos: string[];
  createdAt: string;
}

function PetCard({ pet }: { pet: Pet }) {
  const diasAtras = Math.floor(
    (Date.now() - new Date(pet.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <TouchableOpacity
      style={styles.petCard}
      activeOpacity={0.85}
      onPress={() => router.push(`/pet/${pet._id}` as any)}
    >
      {pet.fotos?.[0] ? (
        <Image source={{ uri: pet.fotos[0] }} style={styles.petPhoto} />
      ) : (
        <View style={styles.petPhotoPlaceholder}>
          <Ionicons name="paw-outline" size={28} color="#CCCCCC" />
        </View>
      )}
      <View style={styles.petInfo}>
        <Text style={styles.petNome}>{pet.nome ?? 'Sem nome'}</Text>
        <Text style={styles.petEspecie}>{pet.especie}</Text>
        {pet.enderecoLabel && (
          <View style={styles.petLocalRow}>
            <Ionicons name="location-outline" size={12} color="#AAAAAA" />
            <Text style={styles.petLocal} numberOfLines={1}>{pet.enderecoLabel}</Text>
          </View>
        )}
        <Text style={styles.petTempo}>
          {diasAtras === 0 ? 'Hoje' : diasAtras === 1 ? 'Ontem' : `${diasAtras} dias atrás`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#DDDDDD" style={{ marginRight: 12 }} />
    </TouchableOpacity>
  );
}

function usePetList(tipo: TabTipo, coords: { lat: number; lng: number } | null, ready: boolean) {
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
      let path = `/pets?tipo=${tipo}&page=${p}&limit=10`;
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
  }, [ready, coords]);

  function loadMore() {
    if (!hasMore || loadingRef.current) return;
    fetchPets(page + 1);
  }

  const refresh = useCallback(() => {
    setRefreshing(true);
    fetchPets(1, true);
  }, []);

  return { pets, loading, refreshing, hasMore, loadMore, refresh };
}

export default function ListaDeProcurados() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [coordsReady, setCoordsReady] = useState(false);
  const [tab, setTab] = useState<TabTipo>('perdido');

  const perdidos = usePetList('perdido', coords, coordsReady);
  const achados  = usePetList('achado',  coords, coordsReady);
  const active   = tab === 'perdido' ? perdidos : achados;

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      }
      setCoordsReady(true);
    })();
  }, []);

  const emptyText = tab === 'perdido'
    ? 'Nenhum pet perdido na sua região'
    : 'Nenhum pet achado na sua região';

  return (
    <SafeAreaView style={styles.safe}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>Lista de Procurados</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrap}>
        <TouchableOpacity
          style={[styles.tab, tab === 'perdido' && styles.tabActive]}
          onPress={() => setTab('perdido')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, tab === 'perdido' && styles.tabTextActive]}>
            🐾 Perdidos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'achado' && styles.tabActive]}
          onPress={() => setTab('achado')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, tab === 'achado' && styles.tabTextActive]}>
            🔍 Achados
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        key={tab}
        data={active.pets}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <PetCard pet={item} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReached={active.loadMore}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl refreshing={active.refreshing} onRefresh={active.refresh} tintColor="#E85D24" />
        }
        ListFooterComponent={
          active.loading ? (
            <ActivityIndicator color="#E85D24" style={{ marginVertical: 20 }} />
          ) : !active.hasMore && active.pets.length > 0 ? (
            <Text style={styles.endText}>Você viu todos os pets da região</Text>
          ) : null
        }
        ListEmptyComponent={
          !active.loading ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="paw-outline" size={40} color="#DDDDDD" />
              <Text style={styles.emptyText}>{emptyText}</Text>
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

  tabsWrap: {
    flexDirection: 'row',
    margin: 16,
    backgroundColor: '#EEEEEE',
    borderRadius: 14,
    padding: 4,
  },
  tab: {
    flex: 1, paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 4, elevation: 2,
  },
  tabText: { fontSize: 14, fontWeight: '600', color: '#AAAAAA' },
  tabTextActive: { color: '#1A1A1A' },

  listContent: { paddingHorizontal: 16, paddingBottom: 32, gap: 10 },

  petCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  petPhoto: { width: 90, height: 90 },
  petPhotoPlaceholder: {
    width: 90, height: 90, backgroundColor: '#F5F5F5',
    alignItems: 'center', justifyContent: 'center',
  },
  petInfo: { flex: 1, padding: 12, justifyContent: 'center', gap: 3 },
  petNome: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  petEspecie: { fontSize: 13, color: '#888888' },
  petLocalRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  petLocal: { fontSize: 12, color: '#AAAAAA', flex: 1 },
  petTempo: { fontSize: 11, color: '#E85D24', fontWeight: '600', marginTop: 4 },

  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 14, color: '#CCCCCC' },
  endText: { textAlign: 'center', fontSize: 13, color: '#CCCCCC', marginVertical: 20 },
});
