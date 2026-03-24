import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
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
import { getAccessToken } from '@/services/auth.storage';

const ESPECIES = ['Cachorro', 'Gato', 'Pássaro', 'Coelho', 'Outro'] as const;
type Especie = (typeof ESPECIES)[number];
const PORTES = ['Pequeno', 'Médio', 'Grande'] as const;
const SEXOS  = ['Macho', 'Fêmea', 'Não sei'] as const;
const MAX_FOTOS = 3;

function formatDate(d: Date) { return d.toLocaleDateString('pt-BR'); }

function ChipGroup<T extends string>({ options, value, onChange }: {
  options: readonly T[]; value: T | null; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.chipRow}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt}
          style={[styles.chip, value === opt && styles.chipActive]}
          onPress={() => onChange(opt)}
          activeOpacity={0.75}
        >
          <Text style={[styles.chipText, value === opt && styles.chipTextActive]}>{opt}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function Toggle({ value, onChange }: { value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.chipRow}>
      {(['Sim', 'Não'] as const).map((opt) => {
        const isActive = opt === 'Sim' ? value === true : value === false;
        return (
          <TouchableOpacity
            key={opt}
            style={[styles.chip, isActive && styles.chipActive]}
            onPress={() => onChange(opt === 'Sim')}
            activeOpacity={0.75}
          >
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function DoeUmPet() {
  const [fotos, setFotos] = useState<string[]>([]);
  const [nome, setNome] = useState('');
  const [especie, setEspecie] = useState<Especie | null>(null);
  const [porte, setPorte] = useState<(typeof PORTES)[number] | null>(null);
  const [sexo, setSexo] = useState<(typeof SEXOS)[number] | null>(null);
  const [castrado, setCastrado] = useState<boolean | null>(null);
  const [vacinado, setVacinado] = useState<boolean | null>(null);
  const [caracteristicas, setCaracteristicas] = useState('');
  const [local, setLocal] = useState<LocationResult | null>(null);
  const [showMapa, setShowMapa] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permissão necessária', 'Permita o acesso à galeria.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) setFotos((prev) => [...prev, result.assets[0].uri]);
  }

  async function pickFromCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permissão necessária', 'Permita o acesso à câmera.'); return; }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) setFotos((prev) => [...prev, result.assets[0].uri]);
  }

  function handleAddPhoto() {
    if (fotos.length >= MAX_FOTOS) { Alert.alert('Limite atingido', `Máximo de ${MAX_FOTOS} fotos.`); return; }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancelar', 'Tirar foto', 'Escolher da galeria'], cancelButtonIndex: 0 },
        (i) => { if (i === 1) pickFromCamera(); else if (i === 2) pickFromGallery(); }
      );
    } else {
      Alert.alert('Adicionar foto', '', [
        { text: 'Câmera', onPress: pickFromCamera },
        { text: 'Galeria', onPress: pickFromGallery },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  }

  async function toBase64(uri: string): Promise<string> {
    if (uri.startsWith('data:')) return uri;
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function handleSubmit() {
    if (!especie) return Alert.alert('Obrigatório', 'Selecione a espécie.');
    if (!local)   return Alert.alert('Obrigatório', 'Informe a localização para entrega.');

    setPublishing(true);
    try {
      const token = await getAccessToken();
      const fotosBase64 = await Promise.all(fotos.map(toBase64));

      const { response, data } = await apiFetch('/pets', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          tipo: 'doacao',
          especie,
          nome: nome.trim() || undefined,
          porte: porte || undefined,
          sexo: sexo || undefined,
          castrado: castrado ?? undefined,
          microchip: vacinado ?? undefined,
          caracteristicas: caracteristicas.trim() || undefined,
          localizacao: { coordinates: [local.longitude, local.latitude] },
          enderecoLabel: local.label,
          fotos: fotosBase64,
        }),
      });

      if (!response.ok) { Alert.alert('Erro', data.error ?? 'Tente novamente.'); return; }

      Alert.alert('Publicado! 🐾', 'Seu pet foi cadastrado para adoção.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Erro de conexão', 'Verifique sua internet e tente novamente.');
    } finally {
      setPublishing(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>Doar um pet</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Sobre o pet</Text>

            {/* Fotos */}
            <View style={styles.field}>
              <Text style={styles.label}>Fotos ({fotos.length}/{MAX_FOTOS})</Text>
              <View style={styles.photosRow}>
                {fotos.map((uri, i) => (
                  <View key={i} style={styles.photoThumbWrap}>
                    <Image source={{ uri }} style={styles.photoThumb} />
                    <TouchableOpacity style={styles.photoRemoveBadge} onPress={() => setFotos((p) => p.filter((_, j) => j !== i))}>
                      <Ionicons name="close" size={11} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
                {fotos.length < MAX_FOTOS && (
                  <TouchableOpacity style={styles.photoAdd} onPress={handleAddPhoto} activeOpacity={0.75}>
                    <Ionicons name="camera-outline" size={26} color="#AAAAAA" />
                    <Text style={styles.photoAddText}>Adicionar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Nome */}
            <View style={styles.field}>
              <Text style={styles.label}>Nome <Text style={styles.optional}>opcional</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="Como ele se chama?"
                placeholderTextColor="#BBBBBB"
                value={nome}
                onChangeText={setNome}
                autoCapitalize="words"
              />
            </View>

            {/* Espécie */}
            <View style={styles.field}>
              <Text style={styles.label}>Espécie *</Text>
              <ChipGroup options={ESPECIES} value={especie} onChange={setEspecie} />
            </View>

            {/* Porte */}
            <View style={styles.field}>
              <Text style={styles.label}>Porte <Text style={styles.optional}>opcional</Text></Text>
              <ChipGroup options={PORTES} value={porte} onChange={setPorte} />
            </View>

            {/* Sexo */}
            <View style={styles.field}>
              <Text style={styles.label}>Sexo <Text style={styles.optional}>opcional</Text></Text>
              <ChipGroup options={SEXOS} value={sexo} onChange={setSexo} />
            </View>

            {/* Castrado */}
            <View style={styles.field}>
              <Text style={styles.label}>É castrado? <Text style={styles.optional}>opcional</Text></Text>
              <Toggle value={castrado} onChange={setCastrado} />
            </View>

            {/* Vacinado */}
            <View style={styles.field}>
              <Text style={styles.label}>É vacinado? <Text style={styles.optional}>opcional</Text></Text>
              <Toggle value={vacinado} onChange={setVacinado} />
            </View>

            {/* Características */}
            <View style={styles.field}>
              <Text style={styles.label}>Conte mais sobre ele <Text style={styles.optional}>opcional</Text></Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Temperamento, histórico, por que está doando..."
                placeholderTextColor="#BBBBBB"
                value={caracteristicas}
                onChangeText={setCaracteristicas}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Local */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Local para entrega</Text>
            <TouchableOpacity
              style={[styles.rowBtn, local && styles.rowBtnFilled]}
              onPress={() => setShowMapa(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="map-outline" size={18} color={local ? '#388E3C' : '#AAAAAA'} />
              <Text style={[styles.rowBtnText, local && styles.rowBtnTextFilled]} numberOfLines={1}>
                {local ? local.label : 'Selecionar no mapa'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, publishing && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={publishing}
          >
            {publishing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="heart-outline" size={20} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>Publicar doação</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <LocationPicker
        visible={showMapa}
        onClose={() => setShowMapa(false)}
        onConfirm={(result) => { setLocal(result); setShowMapa(false); }}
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
  scroll: { padding: 16, gap: 12, paddingBottom: 40 },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, gap: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#333333' },
  optional: { fontWeight: '400', color: '#AAAAAA' },
  input: {
    height: 46, backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE',
    paddingHorizontal: 14, fontSize: 14, color: '#1A1A1A',
  },
  textarea: { height: 100, paddingTop: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E0E0E0', backgroundColor: '#F7F7F7',
  },
  chipActive: { borderColor: '#388E3C', backgroundColor: '#E8F5E9' },
  chipText: { fontSize: 13, color: '#666666' },
  chipTextActive: { color: '#388E3C', fontWeight: '600' },
  photosRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  photoThumbWrap: { position: 'relative' },
  photoThumb: { width: 90, height: 90, borderRadius: 14 },
  photoRemoveBadge: {
    position: 'absolute', top: -6, right: -6,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: '#333333', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#F7F7F7',
  },
  photoAdd: {
    width: 90, height: 90, borderRadius: 14,
    backgroundColor: '#F5F5F5', borderWidth: 1.5, borderColor: '#E0E0E0', borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  photoAddText: { fontSize: 11, color: '#AAAAAA' },
  rowBtn: {
    height: 46, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE', paddingHorizontal: 14,
  },
  rowBtnFilled: { borderColor: '#388E3C', backgroundColor: '#F1F8F1' },
  rowBtnText: { fontSize: 14, color: '#AAAAAA', flex: 1 },
  rowBtnTextFilled: { color: '#388E3C', fontWeight: '500' },
  submitBtn: {
    height: 52, backgroundColor: '#388E3C', borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
