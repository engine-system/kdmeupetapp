import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LocationPicker, LocationResult } from '@/components/LocationPicker';
import { apiFetch } from '@/services/api';

function formatDate(d: Date) {
  return d.toLocaleDateString('pt-BR');
}

export default function Avistar() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [descricao, setDescricao] = useState('');
  const [local, setLocal] = useState<LocationResult | null>(null);
  const [showMapa, setShowMapa] = useState(false);
  const [data, setData] = useState<Date | null>(null);
  const [tempData, setTempData] = useState(new Date());
  const [showCalendario, setShowCalendario] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!nome.trim()) return Alert.alert('Obrigatório', 'Informe seu nome.');
    if (!descricao.trim()) return Alert.alert('Obrigatório', 'Descreva onde e como viu o pet.');
    if (!local) return Alert.alert('Obrigatório', 'Marque onde você viu o pet no mapa.');
    if (!data) return Alert.alert('Obrigatório', 'Informe quando você viu o pet.');

    setLoading(true);
    try {
      const { response, data: resData } = await apiFetch(`/pets/${id}/avistamentos`, {
        method: 'POST',
        body: JSON.stringify({
          nomeContato: nome.trim(),
          telefoneContato: telefone.trim() || undefined,
          descricao: descricao.trim(),
          localizacao: { coordinates: [local.longitude, local.latitude] },
          enderecoLabel: local.label,
          dataAvistamento: data.toISOString(),
        }),
      });

      if (!response.ok) {
        Alert.alert('Erro', resData.error ?? 'Tente novamente.');
        return;
      }

      Alert.alert(
        'Obrigado! 🐾',
        'O dono foi notificado do seu avistamento. Que bom que você ajudou!',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erro de conexão', 'Verifique sua internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>Eu vi esse pet!</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Intro */}
          <View style={styles.intro}>
            <Text style={styles.introIcon}>🐾</Text>
            <Text style={styles.introTitle}>Você pode fazer a diferença!</Text>
            <Text style={styles.introSub}>
              Preencha o que você viu e o dono será avisado imediatamente.
            </Text>
          </View>

          {/* Form */}
          <View style={styles.card}>
            {/* Nome */}
            <View style={styles.field}>
              <Text style={styles.label}>Seu nome *</Text>
              <TextInput
                style={styles.input}
                placeholder="Como você se chama?"
                placeholderTextColor="#BBBBBB"
                value={nome}
                onChangeText={setNome}
                autoCapitalize="words"
              />
            </View>

            {/* Telefone */}
            <View style={styles.field}>
              <Text style={styles.label}>Telefone <Text style={styles.optional}>(opcional)</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="(11) 99999-9999"
                placeholderTextColor="#BBBBBB"
                value={telefone}
                onChangeText={setTelefone}
                keyboardType="phone-pad"
              />
            </View>

            {/* Onde viu */}
            <View style={styles.field}>
              <Text style={styles.label}>Onde você viu o pet? *</Text>
              <TouchableOpacity
                style={[styles.mapBtn, local && styles.mapBtnFilled]}
                onPress={() => setShowMapa(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="map-outline" size={18} color={local ? '#E85D24' : '#AAAAAA'} />
                <Text style={[styles.mapBtnText, local && styles.mapBtnTextFilled]} numberOfLines={1}>
                  {local ? local.label : 'Marcar no mapa'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Quando viu */}
            <View style={styles.field}>
              <Text style={styles.label}>Quando você viu? *</Text>
              <View style={styles.dateRow}>
                <TouchableOpacity
                  style={[styles.mapBtn, { flex: 1 }, data && styles.mapBtnFilled]}
                  onPress={() => setShowCalendario(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="calendar-outline" size={18} color={data ? '#E85D24' : '#AAAAAA'} />
                  <Text style={[styles.mapBtnText, data && styles.mapBtnTextFilled]}>
                    {data ? formatDate(data) : 'Selecionar data'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.hojeBtn} onPress={() => setData(new Date())} activeOpacity={0.8}>
                  <Text style={styles.hojeBtnText}>Hoje</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Descrição */}
            <View style={styles.field}>
              <Text style={styles.label}>O que você viu? *</Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Descreva a situação — onde exatamente, o que o pet estava fazendo, se estava com alguém..."
                placeholderTextColor="#BBBBBB"
                value={descricao}
                onChangeText={setDescricao}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Botão */}
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="send-outline" size={18} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>Avisar o dono</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Mapa */}
      <LocationPicker
        visible={showMapa}
        onClose={() => setShowMapa(false)}
        onConfirm={(result) => { setLocal(result); setShowMapa(false); }}
      />

      {/* Calendário Android */}
      {showCalendario && Platform.OS === 'android' && (
        <DateTimePicker
          value={tempData}
          mode="date"
          maximumDate={new Date()}
          onChange={(_, d) => { setShowCalendario(false); if (d) setData(d); }}
        />
      )}

      {/* Calendário iOS */}
      {Platform.OS === 'ios' && (
        <Modal visible={showCalendario} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Selecionar data</Text>
                <TouchableOpacity onPress={() => setShowCalendario(false)}>
                  <Text style={styles.modalCancel}>Cancelar</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempData}
                mode="date"
                display="inline"
                maximumDate={new Date()}
                locale="pt-BR"
                accentColor="#E85D24"
                onChange={(_, d) => { if (d) setTempData(d); }}
                style={{ alignSelf: 'center' }}
              />
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={() => { setData(tempData); setShowCalendario(false); }}
              >
                <Text style={styles.modalConfirmText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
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
  scroll: { padding: 16, gap: 16, paddingBottom: 40 },

  intro: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  introIcon: { fontSize: 40 },
  introTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  introSub: { fontSize: 13, color: '#888888', textAlign: 'center', lineHeight: 18 },

  card: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#333333' },
  optional: { fontWeight: '400', color: '#AAAAAA' },
  input: {
    height: 46, backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE',
    paddingHorizontal: 14, fontSize: 14, color: '#1A1A1A',
  },
  textarea: { height: 110, paddingTop: 12 },

  mapBtn: {
    height: 46, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE', paddingHorizontal: 14,
  },
  mapBtnFilled: { borderColor: '#E85D24', backgroundColor: '#FFF8F5' },
  mapBtnText: { fontSize: 14, color: '#AAAAAA', flex: 1 },
  mapBtnTextFilled: { color: '#E85D24', fontWeight: '500' },

  dateRow: { flexDirection: 'row', gap: 10 },
  hojeBtn: {
    height: 46, paddingHorizontal: 18, borderRadius: 12,
    backgroundColor: '#E85D24', alignItems: 'center', justifyContent: 'center',
  },
  hojeBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  submitBtn: {
    height: 52, backgroundColor: '#E85D24', borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 36,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  modalCancel: { fontSize: 14, color: '#AAAAAA' },
  modalConfirmBtn: {
    marginTop: 16, height: 50, backgroundColor: '#E85D24',
    borderRadius: 14, alignItems: 'center', justifyContent: 'center',
  },
  modalConfirmText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
