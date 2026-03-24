import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/services/api';

const { width } = Dimensions.get('window');
const CARD_SIZE = (width - 48) / 2;

const ACTIONS: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  route: string;
}[] = [
  { icon: 'paw-outline',    title: 'Perdi meu pet',  route: '/meus-pets-perdidos' },
  { icon: 'search-outline', title: 'Achei um pet',   route: '/achei-um-pet' },
  { icon: 'heart-outline',  title: 'Quero adotar',   route: '/quero-adotar' },
  { icon: 'home-outline',   title: 'Quero doar',     route: '/quero-doar' },
];

interface Stats {
  resolvidos: number;
  procurados: number;
  avistamentos: number;
}

export default function HomeScreen() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    apiFetch('/stats').then(({ data }) => setStats(data));
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.appName}>Kd meu Pet</Text>
        <Text style={styles.headerSub}>O que você precisa hoje?</Text>
      </View>

      {/* Stats */}
      {stats && (
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{stats.resolvidos}</Text>
            <Text style={styles.statLabel}>voltaram{'\n'}pra casa</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{stats.procurados}</Text>
            <Text style={styles.statLabel}>sendo{'\n'}procurados</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{stats.avistamentos}</Text>
            <Text style={styles.statLabel}>avistamentos{'\n'}da comunidade</Text>
          </View>
        </View>
      )}

      {/* Grid 2x2 */}
      <View style={styles.grid}>
        {ACTIONS.map((action) => (
          <TouchableOpacity
            key={action.title}
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => router.push(action.route as any)}
          >
            <View style={styles.iconWrap}>
              <Ionicons name={action.icon} size={30} color="#E85D24" />
            </View>
            <Text style={styles.cardTitle}>{action.title}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Lista de Procurados */}
      <TouchableOpacity
        style={styles.listaBtn}
        activeOpacity={0.85}
        onPress={() => router.push('/lista-de-procurados' as any)}
      >
        <View style={styles.listaBtnLeft}>
          <View style={styles.listaIconWrap}>
            <Ionicons name="list-outline" size={22} color="#E85D24" />
          </View>
          <View>
            <Text style={styles.listaBtnTitle}>Lista de Procurados</Text>
            </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#CCCCCC" />
      </TouchableOpacity>

      {/* Lista de Doações */}
      <TouchableOpacity
        style={[styles.listaBtn, { marginTop: 10 }]}
        activeOpacity={0.85}
        onPress={() => router.push('/lista-de-doacoes' as any)}
      >
        <View style={styles.listaBtnLeft}>
          <View style={[styles.listaIconWrap, { backgroundColor: '#E8F5E9' }]}>
            <Ionicons name="heart-outline" size={22} color="#388E3C" />
          </View>
          <View>
            <Text style={styles.listaBtnTitle}>Lista de Doações</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#CCCCCC" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F7F7' },

  header: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 20 },
  appName: { fontSize: 26, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5 },
  headerSub: { fontSize: 14, color: '#AAAAAA', marginTop: 4 },

  grid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 18, gap: 12, marginBottom: 20,
  },
  card: {
    width: CARD_SIZE, height: CARD_SIZE * 0.85,
    backgroundColor: '#FFFFFF', borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
  },
  iconWrap: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center',
  },
  cardTitle: { fontSize: 13, fontWeight: '600', color: '#1A1A1A', textAlign: 'center' },

  listaBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginHorizontal: 18,
    backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
  },
  listaBtnLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  listaIconWrap: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center',
  },
  listaBtnTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  listaBtnSub: { fontSize: 12, color: '#AAAAAA', marginTop: 2 },

  statsCard: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 18, marginBottom: 14,
    backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statNum: { fontSize: 22, fontWeight: '800', color: '#E85D24' },
  statLabel: { fontSize: 11, color: '#AAAAAA', textAlign: 'center', lineHeight: 15 },
  statDivider: { width: 1, height: 36, backgroundColor: '#F0F0F0' },
});
