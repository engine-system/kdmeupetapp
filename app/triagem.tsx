import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/services/api';

// ─── Tipos ───────────────────────────────────────────────────────────────────

type Moradia     = 'casa_com_quintal' | 'casa_sem_quintal' | 'apto_com_lazer' | 'apto_sem_lazer' | '';
type HorasEmCasa = 'menos_4h' | '4_8h' | 'mais_8h' | 'home_office' | '';
type TevePet     = 'sim_tenho' | 'sim_tive' | 'nao' | '';
type Criancas    = 'nao' | 'sim_ate_5' | 'sim_6_12' | 'sim_acima_12' | '';
type Custos      = 'sim_tranquilo' | 'sim_planejamento' | 'avaliando' | '';
type Emergencia  = 'sim' | 'talvez' | 'nao_sei' | '';

// ─── Helpers de UI ───────────────────────────────────────────────────────────

function Secao({ icon, titulo }: { icon: string; titulo: string }) {
  return (
    <View style={styles.secao}>
      <Text style={styles.secaoIcon}>{icon}</Text>
      <Text style={styles.secaoTitulo}>{titulo}</Text>
    </View>
  );
}

function Pergunta({ numero, texto }: { numero: number; texto: string }) {
  return (
    <Text style={styles.pergunta}>
      <Text style={styles.perguntaNum}>{numero}. </Text>
      {texto}
    </Text>
  );
}

function RadioGroup<T extends string>({
  opcoes,
  valor,
  onChange,
}: {
  opcoes: { key: T; label: string }[];
  valor: T | '';
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.radioGroup}>
      {opcoes.map((op) => {
        const ativo = valor === op.key;
        return (
          <TouchableOpacity
            key={op.key}
            style={[styles.radioOpcao, ativo && styles.radioOpcaoAtiva]}
            onPress={() => onChange(op.key)}
            activeOpacity={0.75}
          >
            <View style={[styles.radioCircle, ativo && styles.radioCircleAtivo]}>
              {ativo && <View style={styles.radioInner} />}
            </View>
            <Text style={[styles.radioLabel, ativo && styles.radioLabelAtivo]}>{op.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Tela ────────────────────────────────────────────────────────────────────

export default function Triagem() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();

  const [moradia,            setMoradia]            = useState<Moradia>('');
  const [horasEmCasa,        setHorasEmCasa]        = useState<HorasEmCasa>('');
  const [viagemPet,          setViagemPet]          = useState('');
  const [tevePetAntes,       setTevePetAntes]       = useState<TevePet>('');
  const [oQueAconteceu,      setOQueAconteceu]      = useState('');
  const [porQueAdotar,       setPorQueAdotar]       = useState('');
  const [criancasEmCasa,     setCriancasEmCasa]     = useState<Criancas>('');
  const [outrosAnimais,      setOutrosAnimais]      = useState<boolean | null>(null);
  const [outrosAnimaisQuais, setOutrosAnimaisQuais] = useState('');
  const [custosFinanceiros,  setCustosFinanceiros]  = useState<Custos>('');
  const [emergenciaVet,      setEmergenciaVet]      = useState<Emergencia>('');
  const [salvando,           setSalvando]           = useState(false);

  const obrigatoriosFaltando =
    !moradia || !horasEmCasa || !tevePetAntes ||
    !criancasEmCasa || outrosAnimais === null ||
    !custosFinanceiros || !emergenciaVet;

  async function handleSalvar() {
    if (obrigatoriosFaltando) {
      Alert.alert('Atenção', 'Por favor responda todas as perguntas de múltipla escolha.');
      return;
    }

    setSalvando(true);
    try {
      const { response } = await apiFetch('/triagem/minha', {
        method: 'POST',
        body: JSON.stringify({
          moradia, horasEmCasa, viagemPet,
          tevePetAntes, oQueAconteceu, porQueAdotar,
          criancasEmCasa, outrosAnimais, outrosAnimaisQuais,
          custosFinanceiros, emergenciaVet,
        }),
      });

      if (!response.ok) {
        Alert.alert('Erro', 'Não foi possível salvar. Tente novamente.');
        return;
      }

      router.replace((redirect ?? '/quero-adotar') as any);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topbarTitle}>Questionário de Triagem</Text>
          <Text style={styles.topbarSub}>Responda com sinceridade 🐾</Text>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* ── MORADIA ── */}
          <Secao icon="🏠" titulo="MORADIA" />
          <View style={styles.card}>
            <Pergunta numero={1} texto="Você mora em casa ou apartamento?" />
            <RadioGroup<Moradia>
              opcoes={[
                { key: 'casa_com_quintal',  label: 'Casa com quintal' },
                { key: 'casa_sem_quintal',  label: 'Casa sem quintal' },
                { key: 'apto_com_lazer',    label: 'Apartamento com área de lazer' },
                { key: 'apto_sem_lazer',    label: 'Apartamento sem área de lazer' },
              ]}
              valor={moradia}
              onChange={setMoradia}
            />
          </View>

          {/* ── ROTINA ── */}
          <Secao icon="🕐" titulo="ROTINA" />
          <View style={styles.card}>
            <Pergunta numero={2} texto="Quantas horas por dia alguém fica em casa?" />
            <RadioGroup<HorasEmCasa>
              opcoes={[
                { key: 'menos_4h',   label: 'Menos de 4h' },
                { key: '4_8h',       label: '4 a 8h' },
                { key: 'mais_8h',    label: 'Mais de 8h' },
                { key: 'home_office', label: 'Home office' },
              ]}
              valor={horasEmCasa}
              onChange={setHorasEmCasa}
            />
          </View>

          <View style={styles.card}>
            <Pergunta numero={3} texto="O que você faria com o pet quando precisar viajar?" />
            <TextInput
              style={styles.textArea}
              placeholder="Descreva sua situação..."
              placeholderTextColor="#CCCCCC"
              multiline
              numberOfLines={3}
              value={viagemPet}
              onChangeText={setViagemPet}
              textAlignVertical="top"
            />
          </View>

          {/* ── EXPERIÊNCIA ── */}
          <Secao icon="🐾" titulo="EXPERIÊNCIA" />
          <View style={styles.card}>
            <Pergunta numero={4} texto="Já teve algum pet antes?" />
            <RadioGroup<TevePet>
              opcoes={[
                { key: 'sim_tenho', label: 'Sim, tenho atualmente' },
                { key: 'sim_tive',  label: 'Sim, já tive' },
                { key: 'nao',       label: 'Não, seria meu primeiro' },
              ]}
              valor={tevePetAntes}
              onChange={setTevePetAntes}
            />
          </View>

          {tevePetAntes === 'sim_tive' && (
            <View style={styles.card}>
              <Pergunta numero={5} texto="Se já teve, o que aconteceu com ele?" />
              <TextInput
                style={styles.textArea}
                placeholder="Conte o que aconteceu..."
                placeholderTextColor="#CCCCCC"
                multiline
                numberOfLines={3}
                value={oQueAconteceu}
                onChangeText={setOQueAconteceu}
                textAlignVertical="top"
              />
            </View>
          )}

          <View style={styles.card}>
            <Pergunta numero={6} texto="Por que você quer adotar agora?" />
            <TextInput
              style={styles.textArea}
              placeholder="Conte um pouco sobre sua motivação..."
              placeholderTextColor="#CCCCCC"
              multiline
              numberOfLines={3}
              value={porQueAdotar}
              onChangeText={setPorQueAdotar}
              textAlignVertical="top"
            />
          </View>

          {/* ── FAMÍLIA ── */}
          <Secao icon="👨‍👩‍👧" titulo="FAMÍLIA" />
          <View style={styles.card}>
            <Pergunta numero={7} texto="Tem crianças em casa?" />
            <RadioGroup<Criancas>
              opcoes={[
                { key: 'nao',         label: 'Não' },
                { key: 'sim_ate_5',   label: 'Sim, até 5 anos' },
                { key: 'sim_6_12',    label: 'Sim, 6–12 anos' },
                { key: 'sim_acima_12', label: 'Sim, acima de 12 anos' },
              ]}
              valor={criancasEmCasa}
              onChange={setCriancasEmCasa}
            />
          </View>

          <View style={styles.card}>
            <Pergunta numero={8} texto="Tem outros animais em casa?" />
            <View style={styles.radioGroup}>
              {[
                { key: false, label: 'Não' },
                { key: true,  label: 'Sim' },
              ].map((op) => {
                const ativo = outrosAnimais === op.key;
                return (
                  <TouchableOpacity
                    key={String(op.key)}
                    style={[styles.radioOpcao, ativo && styles.radioOpcaoAtiva]}
                    onPress={() => setOutrosAnimais(op.key)}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.radioCircle, ativo && styles.radioCircleAtivo]}>
                      {ativo && <View style={styles.radioInner} />}
                    </View>
                    <Text style={[styles.radioLabel, ativo && styles.radioLabelAtivo]}>{op.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {outrosAnimais === true && (
              <TextInput
                style={[styles.textArea, { marginTop: 10 }]}
                placeholder="Qual(is) animais?"
                placeholderTextColor="#CCCCCC"
                value={outrosAnimaisQuais}
                onChangeText={setOutrosAnimaisQuais}
              />
            )}
          </View>

          {/* ── FINANCEIRO ── */}
          <Secao icon="💰" titulo="FINANCEIRO" />
          <View style={styles.card}>
            <Pergunta numero={9} texto="Você tem condições de arcar com os custos do pet (ração, vet, vacinas, higiene)?" />
            <RadioGroup<Custos>
              opcoes={[
                { key: 'sim_tranquilo',     label: 'Sim, tranquilamente' },
                { key: 'sim_planejamento',  label: 'Sim, com planejamento' },
                { key: 'avaliando',         label: 'Ainda estou avaliando' },
              ]}
              valor={custosFinanceiros}
              onChange={setCustosFinanceiros}
            />
          </View>

          <View style={styles.card}>
            <Pergunta numero={10} texto="Você teria como arcar com uma emergência veterinária?" />
            <RadioGroup<Emergencia>
              opcoes={[
                { key: 'sim',     label: 'Sim' },
                { key: 'talvez',  label: 'Talvez' },
                { key: 'nao_sei', label: 'Não sei' },
              ]}
              valor={emergenciaVet}
              onChange={setEmergenciaVet}
            />
          </View>

          <TouchableOpacity
            style={[styles.btnSalvar, obrigatoriosFaltando && styles.btnSalvarDisabled]}
            onPress={handleSalvar}
            activeOpacity={0.85}
            disabled={salvando}
          >
            {salvando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnSalvarText}>Salvar e continuar</Text>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Estilos ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F7F7' },

  topbar: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center',
  },
  topbarTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  topbarSub:   { fontSize: 12, color: '#AAAAAA', marginTop: 1 },

  scroll: { padding: 16, gap: 10 },

  secao: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginTop: 10, marginBottom: 2,
  },
  secaoIcon:   { fontSize: 16 },
  secaoTitulo: { fontSize: 11, fontWeight: '700', color: '#AAAAAA', letterSpacing: 1.2 },

  card: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
    gap: 12,
  },

  pergunta: { fontSize: 14, color: '#1A1A1A', lineHeight: 20 },
  perguntaNum: { fontWeight: '700', color: '#E85D24' },

  radioGroup: { gap: 8 },
  radioOpcao: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, paddingHorizontal: 12,
    borderRadius: 12, borderWidth: 1.5, borderColor: '#EEEEEE',
    backgroundColor: '#FAFAFA',
  },
  radioOpcaoAtiva: { borderColor: '#E85D24', backgroundColor: '#FFF5F2' },
  radioCircle: {
    width: 18, height: 18, borderRadius: 9,
    borderWidth: 2, borderColor: '#CCCCCC',
    alignItems: 'center', justifyContent: 'center',
  },
  radioCircleAtivo: { borderColor: '#E85D24' },
  radioInner: {
    width: 8, height: 8, borderRadius: 4, backgroundColor: '#E85D24',
  },
  radioLabel:      { fontSize: 14, color: '#555555' },
  radioLabelAtivo: { color: '#E85D24', fontWeight: '600' },

  textArea: {
    borderWidth: 1.5, borderColor: '#EEEEEE', borderRadius: 12,
    padding: 12, fontSize: 14, color: '#1A1A1A',
    backgroundColor: '#FAFAFA', minHeight: 80,
  },

  btnSalvar: {
    marginTop: 16, backgroundColor: '#E85D24',
    borderRadius: 16, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  btnSalvarDisabled: { backgroundColor: '#CCCCCC' },
  btnSalvarText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
