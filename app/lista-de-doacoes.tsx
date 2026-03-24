import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/services/api';

type Categoria = 'todas' | 'racao' | 'medicamento' | 'acessorio' | 'casinha' | 'outro';

const FILTROS: { key: Categoria; label: string }[] = [
  { key: 'todas',       label: 'Todas' },
  { key: 'racao',       label: 'Ração' },
  { key: 'medicamento', label: 'Medicamentos' },
  { key: 'acessorio',   label: 'Acessórios' },
  { key: 'casinha',     label: 'Casinha' },
  { key: 'outro',       label: 'Outros' },
];

const COR_CATEGORIA: Record<string, { cor: string; fundo: string; icon: keyof typeof Ionicons.glyphMap }> = {
  racao:       { cor: '#388E3C', fundo: '#E8F5E9', icon: 'nutrition' },
  medicamento: { cor: '#1976D2', fundo: '#E3F2FD', icon: 'medkit' },
  acessorio:   { cor: '#7B1FA2', fundo: '#F3E5F5', icon: 'gift' },
  casinha:     { cor: '#00796B', fundo: '#E0F2F1', icon: 'home' },
  outro:       { cor: '#546E7A', fundo: '#ECEFF1', icon: 'cube' },
};

interface DoacaoItem {
  _id: string;
  categoria: string;
  titulo: string;
  descricao?: string;
  fotos: string[];
  enderecoLabel?: string;
  createdAt: string;
}

function ItemCard({ item }: { item: DoacaoItem }) {
  const cfg = COR_CATEGORIA[item.categoria] ?? COR_CATEGORIA.outro;
  const diasAtras = Math.floor(
    (Date.now() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <View style={styles.card}>
      {item.fotos?.[0] ? (
        <Image source={{ uri: item.fotos[0] }} style={styles.cardPhoto} />
      ) : (
        <View style={[styles.cardPhotoPlaceholder, { backgroundColor: cfg.fundo }]}>
          <Ionicons name={cfg.icon} size={26} color={cfg.cor} />
        </View>
      )}
      <View style={styles.cardInfo}>
        <View style={[styles.catBadge, { backgroundColor: cfg.fundo }]}>
          <Text style={[styles.catBadgeText, { color: cfg.cor }]}>
            {FILTROS.find((f) => f.key === item.categoria)?.label ?? 'Outro'}
          </Text>
        </View>
        <Text style={styles.cardTitulo} numberOfLines={2}>{item.titulo}</Text>
        {item.enderecoLabel && (
          <View style={styles.localRow}>
            <Ionicons name="location-outline" size={12} color="#AAAAAA" />
            <Text style={styles.localText} numberOfLines={1}>{item.enderecoLabel}</Text>
          </View>
        )}
        <Text style={styles.cardTempo}>
          {diasAtras === 0 ? 'Hoje' : diasAtras === 1 ? 'Ontem' : `${diasAtras} dias atrás`}
        </Text>
      </View>
    </View>
  );
}

function useItemList(categoria: Categoria, coords: { lat: number; lng: number } | null, ready: boolean) {
  const [items, setItems] = useState<DoacaoItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const loadingRef = useRef(false);
  const coordsRef = useRef(coords);
  coordsRef.current = coords;

  async function fetchItems(p: number, reset = false) {
    if (loadingRef.current) return;
    loadingRef.current = true;
    if (p === 1) setLoading(true);
    try {
      const pos = coordsRef.current;
      let path = `/doacoes?page=${p}&limit=10`;
      if (categoria !== 'todas') path += `&categoria=${categoria}`;
      if (pos) path += `&lat=${pos.lat}&lng=${pos.lng}`;
      const { response, data } = await apiFetch(path);
      if (!response.ok) return;
      setItems((prev) => (p === 1 || reset ? data.items : [...prev, ...data.items]));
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
    fetchItems(1, true);
  }, [ready, coords, categoria]);

  function loadMore() {
    if (!hasMore || loadingRef.current) return;
    fetchItems(page + 1);
  }

  const refresh = useCallback(() => {
    setRefreshing(true);
    fetchItems(1, true);
  }, [categoria]);

  return { items, loading, refreshing, hasMore, loadMore, refresh };
}

export default function ListaDeDoacoes() {
  const [categoria, setCategoria] = useState<Categoria>('todas');
  const [showFiltro, setShowFiltro] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [coordsReady, setCoordsReady] = useState(false);

  const { items, loading, refreshing, hasMore, loadMore, refresh } = useItemList(categoria, coords, coordsReady);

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

  const labelAtivo = FILTROS.find((f) => f.key === categoria)?.label ?? 'Todas';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>Lista de Doações</Text>
        <TouchableOpacity
          style={[styles.filtroBtn, categoria !== 'todas' && styles.filtroBtnActive]}
          onPress={() => setShowFiltro(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="options-outline" size={16} color={categoria !== 'todas' ? '#388E3C' : '#1A1A1A'} />
          <Text style={[styles.filtroBtnText, categoria !== 'todas' && styles.filtroBtnTextActive]}>
            {labelAtivo}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal de filtro */}
      <Modal visible={showFiltro} transparent animationType="slide">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowFiltro(false)} />
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Filtrar por categoria</Text>
          {FILTROS.map((f) => {
            const cfg = COR_CATEGORIA[f.key];
            const isActive = categoria === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.modalOption, isActive && styles.modalOptionActive]}
                onPress={() => { setCategoria(f.key); setShowFiltro(false); }}
                activeOpacity={0.8}
              >
                {cfg ? (
                  <View style={[styles.modalOptionIcon, { backgroundColor: cfg.fundo }]}>
                    <Ionicons name={cfg.icon} size={18} color={cfg.cor} />
                  </View>
                ) : (
                  <View style={[styles.modalOptionIcon, { backgroundColor: '#E8F5E9' }]}>
                    <Ionicons name="list-outline" size={18} color="#388E3C" />
                  </View>
                )}
                <Text style={[styles.modalOptionText, isActive && styles.modalOptionTextActive]}>
                  {f.label}
                </Text>
                {isActive && <Ionicons name="checkmark" size={18} color="#388E3C" />}
              </TouchableOpacity>
            );
          })}
        </View>
      </Modal>

      <FlatList
        key={categoria}
        data={items}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <ItemCard item={item} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#388E3C" />
        }
        ListFooterComponent={
          loading ? (
            <ActivityIndicator color="#388E3C" style={{ marginVertical: 20 }} />
          ) : !hasMore && items.length > 0 ? (
            <Text style={styles.endText}>Você viu todas as doações da região</Text>
          ) : null
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="heart-outline" size={40} color="#DDDDDD" />
              <Text style={styles.emptyText}>Nenhuma doação disponível</Text>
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

  filtroBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
    backgroundColor: '#F5F5F5',
  },
  filtroBtnActive: { backgroundColor: '#E8F5E9' },
  filtroBtnText: { fontSize: 13, fontWeight: '600', color: '#1A1A1A' },
  filtroBtnTextActive: { color: '#388E3C' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 40, gap: 4,
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0',
    alignSelf: 'center', marginBottom: 16,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A', marginBottom: 8 },
  modalOption: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 13, paddingHorizontal: 4,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  modalOptionActive: { },
  modalOptionIcon: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  modalOptionText: { flex: 1, fontSize: 15, color: '#333333', fontWeight: '500' },
  modalOptionTextActive: { color: '#388E3C', fontWeight: '700' },

  listContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, gap: 10 },

  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  cardPhoto: { width: 90, height: 90, resizeMode: 'cover' },
  cardPhotoPlaceholder: {
    width: 90, height: 90, alignItems: 'center', justifyContent: 'center',
  },
  cardInfo: { flex: 1, padding: 12, gap: 4 },
  catBadge: {
    alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8,
  },
  catBadgeText: { fontSize: 10, fontWeight: '700' },
  cardTitulo: { fontSize: 14, fontWeight: '700', color: '#1A1A1A', lineHeight: 19 },
  localRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  localText: { fontSize: 12, color: '#AAAAAA', flex: 1 },
  cardTempo: { fontSize: 11, color: '#388E3C', fontWeight: '600' },

  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 14, color: '#CCCCCC' },
  endText: { textAlign: 'center', fontSize: 13, color: '#CCCCCC', marginVertical: 20 },
});
