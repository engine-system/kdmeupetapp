import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const CATEGORIAS = [
  {
    key: 'pet',
    icon: 'paw' as const,
    cor: '#E85D24',
    fundo: '#FFF0EB',
    titulo: 'Animal para adoção',
    descricao: 'Cão, gato, pássaro ou qualquer bichinho que precisa de um lar.',
    rota: '/doe-um-pet',
  },
  {
    key: 'racao',
    icon: 'nutrition' as const,
    cor: '#388E3C',
    fundo: '#E8F5E9',
    titulo: 'Ração / Alimento',
    descricao: 'Ração seca ou úmida, sachê, petisco, alimento caseiro.',
    rota: '/doe-um-item?categoria=racao',
  },
  {
    key: 'medicamento',
    icon: 'medkit' as const,
    cor: '#1976D2',
    fundo: '#E3F2FD',
    titulo: 'Medicamentos',
    descricao: 'Vermífugos, antipulgas, vitaminas, outros medicamentos.',
    rota: '/doe-um-item?categoria=medicamento',
  },
  {
    key: 'acessorio',
    icon: 'gift' as const,
    cor: '#7B1FA2',
    fundo: '#F3E5F5',
    titulo: 'Acessórios & Brinquedos',
    descricao: 'Coleira, guia, roupinha, brinquedos, cumbuca, arranhador.',
    rota: '/doe-um-item?categoria=acessorio',
  },
  {
    key: 'casinha',
    icon: 'home' as const,
    cor: '#00796B',
    fundo: '#E0F2F1',
    titulo: 'Casinha & Cama',
    descricao: 'Casinha, cama, manta, arranhador, transportadora.',
    rota: '/doe-um-item?categoria=casinha',
  },
  {
    key: 'outro',
    icon: 'cube' as const,
    cor: '#546E7A',
    fundo: '#ECEFF1',
    titulo: 'Outros',
    descricao: 'Qualquer outra coisa útil para pets ou seus donos.',
    rota: '/doe-um-item?categoria=outro',
  },
] as const;

export default function QueroDoar() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>Quero doar</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>O que você quer doar?</Text>

        {CATEGORIAS.map((cat) => (
          <TouchableOpacity
            key={cat.key}
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => router.push(cat.rota as any)}
          >
            <View style={[styles.iconWrap, { backgroundColor: cat.fundo }]}>
              <Ionicons name={cat.icon} size={26} color={cat.cor} />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardTitulo}>{cat.titulo}</Text>
              <Text style={styles.cardDescricao}>{cat.descricao}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#CCCCCC" />
          </TouchableOpacity>
        ))}
      </ScrollView>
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

  scroll: { padding: 16, gap: 12, paddingBottom: 40 },
  intro: { fontSize: 20, fontWeight: '800', color: '#1A1A1A', marginBottom: 4 },

  card: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  iconWrap: {
    width: 52, height: 52, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  cardText: { flex: 1, gap: 3 },
  cardTitulo: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  cardDescricao: { fontSize: 12, color: '#AAAAAA', lineHeight: 17 },
});
