import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/services/api';
import { getAccessToken } from '@/services/auth.storage';

interface PetMeu {
  _id: string;
  nome?: string;
  especie: string;
  fotos: string[];
  enderecoLabel?: string;
  createdAt: string;
  avistamentosCount: number;
}

function PetCard({ pet, onPress }: { pet: PetMeu; onPress: () => void }) {
  const diasAtras = Math.floor(
    (Date.now() - new Date(pet.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {pet.fotos?.[0] ? (
        <Image source={{ uri: pet.fotos[0] }} style={styles.cardPhoto} />
      ) : (
        <View style={styles.cardPhotoPlaceholder}>
          <Ionicons name="paw-outline" size={24} color="#CCCCCC" />
        </View>
      )}
      <View style={styles.cardInfo}>
        <Text style={styles.cardNome}>{pet.nome ?? 'Sem nome'}</Text>
        <Text style={styles.cardEspecie}>{pet.especie}</Text>
        {pet.enderecoLabel ? (
          <View style={styles.localRow}>
            <Ionicons name="location-outline" size={12} color="#AAAAAA" />
            <Text style={styles.localText} numberOfLines={1}>{pet.enderecoLabel}</Text>
          </View>
        ) : null}
        <Text style={styles.cardTempo}>
          {diasAtras === 0 ? 'Hoje' : diasAtras === 1 ? 'Ontem' : `${diasAtras} dias atrás`}
        </Text>
      </View>
      {pet.avistamentosCount > 0 && (
        <View style={styles.badge}>
          <Ionicons name="eye-outline" size={11} color="#FFFFFF" />
          <Text style={styles.badgeText}>{pet.avistamentosCount}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={18} color="#CCCCCC" />
    </TouchableOpacity>
  );
}

export default function MeusPetsPerdidos() {
  const [pets, setPets] = useState<PetMeu[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        router.replace('/(auth)/login' as any);
        return;
      }
      const { response, data } = await apiFetch('/pets/meus?tipo=perdido');
      if (!response.ok) return;
      if ((data as PetMeu[]).length === 0) {
        router.replace('/perdi-meu-pet' as any);
        return;
      }
      setPets(data as PetMeu[]);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#E85D24" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>Meus pets perdidos</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={pets}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <PetCard
            pet={item}
            onPress={() => router.push(`/pet/${item._id}` as any)}
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text style={styles.listHeader}>
            Toque em um pet para ver avistamentos ou editar.
          </Text>
        }
      />

      {/* FAB — cadastrar novo */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/perdi-meu-pet' as any)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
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

  list: { padding: 16, gap: 10, paddingBottom: 96 },
  listHeader: { fontSize: 13, color: '#AAAAAA', marginBottom: 4 },

  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
    paddingRight: 14,
  },
  cardPhoto: { width: 80, height: 80 },
  cardPhotoPlaceholder: {
    width: 80, height: 80, backgroundColor: '#F5F5F5',
    alignItems: 'center', justifyContent: 'center',
  },
  cardInfo: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, gap: 3 },
  cardNome: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  cardEspecie: { fontSize: 13, color: '#888888' },
  localRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  localText: { fontSize: 12, color: '#AAAAAA', flex: 1 },
  cardTempo: { fontSize: 11, color: '#E85D24', fontWeight: '600', marginTop: 2 },

  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#E85D24', borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 4, marginRight: 8,
  },
  badgeText: { fontSize: 11, color: '#FFFFFF', fontWeight: '700' },

  fab: {
    position: 'absolute', bottom: 28, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#E85D24',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E85D24', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
});
