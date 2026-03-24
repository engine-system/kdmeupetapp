import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/services/api';
import { getUser } from '@/services/auth.storage';

interface Pet {
  _id: string;
  userId: string;
  tipo: string;
  nome?: string;
  especie: string;
  cor?: string;
  raca?: string;
  porte?: string;
  sexo?: string;
  castrado?: boolean;
  coleira?: boolean;
  microchip?: boolean;
  caracteristicas?: string;
  enderecoLabel?: string;
  fotos: string[];
  dataOcorrencia?: string;
  createdAt: string;
}

interface Avistamento {
  _id: string;
  nomeContato: string;
  telefoneContato?: string;
  descricao: string;
  enderecoLabel?: string;
  dataAvistamento: string;
}

function InfoRow({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={16} color="#AAAAAA" />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function AvistamentoCard({ av }: { av: Avistamento }) {
  const data = new Date(av.dataAvistamento).toLocaleDateString('pt-BR');
  return (
    <View style={styles.avCard}>
      <View style={styles.avHeader}>
        <View style={styles.avAvatar}>
          <Ionicons name="person-outline" size={16} color="#E85D24" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.avNome}>{av.nomeContato}</Text>
          {av.telefoneContato ? (
            <Text style={styles.avTelefone}>{av.telefoneContato}</Text>
          ) : null}
        </View>
        <Text style={styles.avData}>{data}</Text>
      </View>
      {av.enderecoLabel ? (
        <View style={styles.avLocalRow}>
          <Ionicons name="location-outline" size={12} color="#AAAAAA" />
          <Text style={styles.avLocal} numberOfLines={1}>{av.enderecoLabel}</Text>
        </View>
      ) : null}
      <Text style={styles.avDescricao}>{av.descricao}</Text>
    </View>
  );
}

export default function PetDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<Pet | null>(null);
  const [loading, setLoading] = useState(true);
  const [fotoAtiva, setFotoAtiva] = useState(0);
  const [isOwner, setIsOwner] = useState(false);
  const [avistamentos, setAvistamentos] = useState<Avistamento[]>([]);
  const [loadingAv, setLoadingAv] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch(`/pets/${id}`),
      getUser(),
    ]).then(([{ data }, user]) => {
      setPet(data);
      setLoading(false);
      if (user && data?.userId && data.userId.toString() === user._id) {
        setIsOwner(true);
        setLoadingAv(true);
        apiFetch(`/pets/${id}/avistamentos`).then(({ data: avs }) => {
          setAvistamentos(avs ?? []);
          setLoadingAv(false);
        });
      }
    });
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#E85D24" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  if (!pet) return null;

  const diasAtras = Math.floor(
    (Date.now() - new Date(pet.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  const editRoute = pet.tipo === 'achado'
    ? `/achei-um-pet?id=${id}`
    : `/perdi-meu-pet?id=${id}`;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>
          {pet.tipo === 'perdido' ? 'Pet perdido' : pet.tipo === 'achado' ? 'Pet achado' : 'Pet'}
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Fotos */}
        {pet.fotos.length > 0 && (
          <View style={styles.fotosWrap}>
            <Image source={{ uri: pet.fotos[fotoAtiva] }} style={styles.fotoMain} />
            {pet.fotos.length > 1 && (
              <View style={styles.fotoThumbs}>
                {pet.fotos.map((uri, i) => (
                  <TouchableOpacity key={i} onPress={() => setFotoAtiva(i)} activeOpacity={0.8}>
                    <Image
                      source={{ uri }}
                      style={[styles.fotoThumb, fotoAtiva === i && styles.fotoThumbActive]}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Info principal */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.petNome}>{pet.nome ?? 'Sem nome'}</Text>
              <Text style={styles.petEspecie}>{pet.especie}{pet.raca ? ` · ${pet.raca}` : ''}</Text>
            </View>
            <View style={styles.tempoBadge}>
              <Text style={styles.tempoBadgeText}>
                {diasAtras === 0 ? 'Hoje' : diasAtras === 1 ? 'Ontem' : `${diasAtras}d atrás`}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {pet.enderecoLabel && (
            <InfoRow icon="location-outline" label="Visto em" value={pet.enderecoLabel} />
          )}
          {pet.cor && <InfoRow icon="color-palette-outline" label="Cor" value={pet.cor} />}
          {pet.porte && <InfoRow icon="resize-outline" label="Porte" value={pet.porte} />}
          {pet.sexo && <InfoRow icon="male-female-outline" label="Sexo" value={pet.sexo} />}
          {pet.castrado != null && (
            <InfoRow icon="medical-outline" label="Castrado" value={pet.castrado ? 'Sim' : 'Não'} />
          )}
          {pet.coleira != null && (
            <InfoRow icon="link-outline" label="Coleira" value={pet.coleira ? 'Sim' : 'Não'} />
          )}
          {pet.microchip != null && (
            <InfoRow icon="hardware-chip-outline" label="Microchip" value={pet.microchip ? 'Sim' : 'Não'} />
          )}
        </View>

        {/* Características */}
        {pet.caracteristicas && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Características únicas</Text>
            <Text style={styles.caracteristicas}>{pet.caracteristicas}</Text>
          </View>
        )}

        {/* Avistamentos — somente dono */}
        {isOwner && (
          <View style={styles.card}>
            <View style={styles.avSectionHeader}>
              <Text style={styles.cardTitle}>
                Avistamentos{avistamentos.length > 0 ? ` (${avistamentos.length})` : ''}
              </Text>
              {avistamentos.length > 0 && (
                <View style={styles.avNewBadge}>
                  <Text style={styles.avNewBadgeText}>Novo</Text>
                </View>
              )}
            </View>
            {loadingAv ? (
              <ActivityIndicator color="#E85D24" />
            ) : avistamentos.length === 0 ? (
              <View style={styles.avEmpty}>
                <Ionicons name="eye-off-outline" size={28} color="#DDDDDD" />
                <Text style={styles.avEmptyText}>Nenhum avistamento ainda</Text>
                <Text style={styles.avEmptySubText}>
                  Quando alguém ver seu pet, as informações aparecerão aqui.
                </Text>
              </View>
            ) : (
              avistamentos.map((av) => <AvistamentoCard key={av._id} av={av} />)
            )}
          </View>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        {isOwner ? (
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            activeOpacity={0.85}
            onPress={() => router.push(editRoute as any)}
          >
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>Editar publicação</Text>
          </TouchableOpacity>
        ) : pet.tipo === 'perdido' ? (
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.85}
            onPress={() => router.push(`/pet/${id}/avistar` as any)}
          >
            <Ionicons name="eye-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>Eu vi esse pet!</Text>
          </TouchableOpacity>
        ) : pet.tipo === 'adocao' ? (
          <TouchableOpacity
            style={[styles.actionBtn, styles.adocaoBtn]}
            activeOpacity={0.85}
            onPress={() => router.push(`/pet/${id}/interesse` as any)}
          >
            <Ionicons name="heart-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>Tenho interesse!</Text>
          </TouchableOpacity>
        ) : null}
      </View>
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
  scroll: { paddingBottom: 100 },

  // Fotos
  fotosWrap: { backgroundColor: '#FFFFFF', marginBottom: 12 },
  fotoMain: { width: '100%', height: 280 },
  fotoThumbs: { flexDirection: 'row', gap: 8, padding: 12 },
  fotoThumb: { width: 60, height: 60, borderRadius: 10, opacity: 0.5 },
  fotoThumbActive: { opacity: 1, borderWidth: 2, borderColor: '#E85D24' },

  // Card
  card: {
    backgroundColor: '#FFFFFF', marginHorizontal: 16, marginBottom: 12,
    borderRadius: 16, padding: 16, gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  petNome: { fontSize: 22, fontWeight: '800', color: '#1A1A1A' },
  petEspecie: { fontSize: 14, color: '#888888', marginTop: 2 },
  tempoBadge: {
    backgroundColor: '#FFF0EB', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  tempoBadgeText: { fontSize: 12, color: '#E85D24', fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#F5F5F5' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoLabel: { fontSize: 13, color: '#AAAAAA', width: 70 },
  infoValue: { fontSize: 13, color: '#1A1A1A', fontWeight: '500', flex: 1 },
  caracteristicas: { fontSize: 14, color: '#555555', lineHeight: 20 },

  // Avistamentos
  avSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avNewBadge: {
    backgroundColor: '#E85D24', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  avNewBadgeText: { fontSize: 10, color: '#FFFFFF', fontWeight: '700' },
  avEmpty: { alignItems: 'center', paddingVertical: 16, gap: 6 },
  avEmptyText: { fontSize: 14, color: '#AAAAAA', fontWeight: '600' },
  avEmptySubText: { fontSize: 12, color: '#CCCCCC', textAlign: 'center', lineHeight: 18 },
  avCard: {
    backgroundColor: '#F9F9F9', borderRadius: 12, padding: 12, gap: 6,
    borderWidth: 1, borderColor: '#F0F0F0',
  },
  avHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avAvatar: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center',
  },
  avNome: { fontSize: 14, fontWeight: '700', color: '#1A1A1A' },
  avTelefone: { fontSize: 12, color: '#888888' },
  avData: { fontSize: 11, color: '#AAAAAA' },
  avLocalRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  avLocal: { fontSize: 12, color: '#AAAAAA', flex: 1 },
  avDescricao: { fontSize: 13, color: '#555555', lineHeight: 19 },

  // Footer
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: 16, paddingBottom: 32,
    backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F0F0F0',
  },
  actionBtn: {
    height: 52, backgroundColor: '#E85D24', borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  editBtn: { backgroundColor: '#1A1A1A' },
  adocaoBtn: { backgroundColor: '#D81B60' },
  actionBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
