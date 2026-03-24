import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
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

import { LocationPicker, LocationResult } from '@/components/LocationPicker';
import { apiFetch } from '@/services/api';
import { getAccessToken } from '@/services/auth.storage';

const CONFIG: Record<string, { titulo: string; cor: string; fundo: string; icon: keyof typeof Ionicons.glyphMap; placeholder: string }> = {
  racao:       { titulo: 'Doar ração',          cor: '#388E3C', fundo: '#E8F5E9', icon: 'nutrition',  placeholder: 'Ex: Ração Golden para cães adultos, 2kg, aberta...' },
  medicamento: { titulo: 'Doar medicamentos',   cor: '#1976D2', fundo: '#E3F2FD', icon: 'medkit',     placeholder: 'Ex: Bravecto (antipulgas), validade 2025, 1 comprimido...' },
  acessorio:   { titulo: 'Doar acessórios',     cor: '#7B1FA2', fundo: '#F3E5F5', icon: 'gift',       placeholder: 'Ex: Coleira de couro, tamanho M, pouco usada...' },
  casinha:     { titulo: 'Doar casinha/cama',   cor: '#00796B', fundo: '#E0F2F1', icon: 'home',       placeholder: 'Ex: Casinha de madeira para porte médio, boa conservação...' },
  outro:       { titulo: 'Fazer uma doação',    cor: '#546E7A', fundo: '#ECEFF1', icon: 'cube',       placeholder: 'Descreva o que você quer doar...' },
};

const MAX_FOTOS = 3;

export default function DoeUmItem() {
  const { categoria } = useLocalSearchParams<{ categoria: string }>();
  const config = CONFIG[categoria ?? 'outro'] ?? CONFIG.outro;

  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [fotos, setFotos] = useState<string[]>([]);
  const [local, setLocal] = useState<LocationResult | null>(null);
  const [showMapa, setShowMapa] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permissão necessária', 'Permita o acesso à galeria.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) setFotos((p) => [...p, result.assets[0].uri]);
  }

  async function pickFromCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permissão necessária', 'Permita o acesso à câmera.'); return; }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) setFotos((p) => [...p, result.assets[0].uri]);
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
    const r = await fetch(uri);
    const blob = await r.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function handleSubmit() {
    if (!titulo.trim()) return Alert.alert('Obrigatório', 'Informe um título para a doação.');
    if (!local) return Alert.alert('Obrigatório', 'Informe a localização para retirada.');

    setPublishing(true);
    try {
      const token = await getAccessToken();
      const fotosBase64 = await Promise.all(fotos.map(toBase64));

      const { response, data } = await apiFetch('/doacoes', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          categoria,
          titulo: titulo.trim(),
          descricao: descricao.trim() || undefined,
          fotos: fotosBase64,
          localizacao: { coordinates: [local.longitude, local.latitude] },
          enderecoLabel: local.label,
        }),
      });

      if (!response.ok) { Alert.alert('Erro', data.error ?? 'Tente novamente.'); return; }

      Alert.alert('Publicado!', 'Sua doação foi cadastrada com sucesso.', [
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
        <Text style={styles.topbarTitle}>{config.titulo}</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Ícone ilustrativo */}
          <View style={[styles.iconHeader, { backgroundColor: config.fundo }]}>
            <Ionicons name={config.icon} size={36} color={config.cor} />
          </View>

          <View style={styles.card}>
            {/* Título */}
            <View style={styles.field}>
              <Text style={styles.label}>O que você vai doar? *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Ração Golden 3kg, Coleira M..."
                placeholderTextColor="#BBBBBB"
                value={titulo}
                onChangeText={setTitulo}
              />
            </View>

            {/* Descrição */}
            <View style={styles.field}>
              <Text style={styles.label}>Detalhes <Text style={styles.optional}>opcional</Text></Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder={config.placeholder}
                placeholderTextColor="#BBBBBB"
                value={descricao}
                onChangeText={setDescricao}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            {/* Fotos */}
            <View style={styles.field}>
              <Text style={styles.label}>Fotos <Text style={styles.optional}>opcional · {fotos.length}/{MAX_FOTOS}</Text></Text>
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
                    <Text style={styles.photoAddText}>Foto</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Local */}
            <View style={styles.field}>
              <Text style={styles.label}>Local para retirada *</Text>
              <TouchableOpacity
                style={[styles.rowBtn, local && styles.rowBtnFilled]}
                onPress={() => setShowMapa(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="map-outline" size={18} color={local ? config.cor : '#AAAAAA'} />
                <Text style={[styles.rowBtnText, local && { color: config.cor, fontWeight: '500' }]} numberOfLines={1}>
                  {local ? local.label : 'Selecionar no mapa'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: config.cor }, publishing && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={publishing}
          >
            {publishing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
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

  iconHeader: {
    alignSelf: 'center', width: 72, height: 72, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },

  card: {
    backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, gap: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#333333' },
  optional: { fontWeight: '400', color: '#AAAAAA' },
  input: {
    height: 46, backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE',
    paddingHorizontal: 14, fontSize: 14, color: '#1A1A1A',
  },
  textarea: { height: 100, paddingTop: 12 },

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
  rowBtnFilled: { borderColor: '#DDDDDD', backgroundColor: '#F9F9F9' },
  rowBtnText: { fontSize: 14, color: '#AAAAAA', flex: 1 },

  submitBtn: {
    height: 52, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
