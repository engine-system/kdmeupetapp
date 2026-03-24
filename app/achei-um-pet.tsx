import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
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

// ─── Dados ───────────────────────────────────────────────────────────────────

const ESPECIES = ['Cachorro', 'Gato', 'Pássaro', 'Coelho', 'Outro'] as const;
type Especie = (typeof ESPECIES)[number];

const RACAS_CACHORRO = [
  'SRD (Vira-lata)', 'Labrador', 'Golden Retriever', 'Bulldog', 'Poodle',
  'Beagle', 'Rottweiler', 'Pastor Alemão', 'Shih Tzu', 'Yorkshire',
  'Dachshund', 'Buldogue Francês', 'Husky Siberiano', 'Maltês', 'Border Collie',
  'Spitz Alemão', 'Pinscher', 'Chow-Chow', 'Akita', 'Pit Bull',
];

const RACAS_GATO = [
  'SRD (Vira-lata)', 'Persa', 'Siamês', 'Maine Coon', 'Ragdoll',
  'Bengal', 'Angorá', 'British Shorthair', 'Scottish Fold', 'Sphynx',
  'Abissínio', 'Birmanês', 'Russian Blue', 'Norueguês da Floresta',
];

const CORES = [
  'Preto', 'Branco', 'Caramelo', 'Cinza', 'Marrom',
  'Bege', 'Malhado', 'Rajado', 'Bicolor', 'Tricolor',
];

const PORTES   = ['Pequeno', 'Médio', 'Grande'] as const;
const SEXOS    = ['Macho', 'Fêmea', 'Não sei'] as const;
const MAX_FOTOS = 3;

function formatDate(d: Date) {
  return d.toLocaleDateString('pt-BR');
}

// ─── Componentes auxiliares ───────────────────────────────────────────────────

function FieldLabel({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <View style={styles.fieldLabelRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {optional && <Text style={styles.optional}>opcional</Text>}
    </View>
  );
}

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

// ─── Tela principal ───────────────────────────────────────────────────────────

export default function AcheiUmPet() {
  const { id: editId } = useLocalSearchParams<{ id?: string }>();

  // Parte 1
  const [fotos, setFotos] = useState<string[]>([]);
  const [nome, setNome] = useState('');
  const [especie, setEspecie] = useState<Especie | null>(null);
  const [cor, setCor] = useState<string | null>(null);
  const [corCustom, setCorCustom] = useState('');
  const [local, setLocal] = useState<LocationResult | null>(null);
  const [showMapa, setShowMapa] = useState(false);
  const [data, setData] = useState<Date | null>(null);
  const [tempData, setTempData] = useState(new Date());
  const [showCalendario, setShowCalendario] = useState(false);

  // Parte 2
  const [expandido, setExpandido] = useState(false);
  const [raca, setRaca] = useState('');
  const [racaQuery, setRacaQuery] = useState('');
  const [racaFocused, setRacaFocused] = useState(false);
  const [porte, setPorte] = useState<(typeof PORTES)[number] | null>(null);
  const [sexo, setSexo] = useState<(typeof SEXOS)[number] | null>(null);
  const [castrado, setCastrado] = useState<boolean | null>(null);
  const [coleira, setColeira] = useState<boolean | null>(null);
  const [microchip, setMicrochip] = useState<boolean | null>(null);
  const [caracteristicas, setCaracteristicas] = useState('');
  const [publishing, setPublishing] = useState(false);

  // Carrega dados para edição
  useEffect(() => {
    if (!editId) return;
    apiFetch(`/pets/${editId}`).then(({ data: pet }) => {
      if (!pet) return;
      if (pet.fotos?.length) setFotos(pet.fotos);
      if (pet.nome) setNome(pet.nome);
      if (pet.especie) setEspecie(pet.especie as Especie);
      if (pet.cor) {
        if (CORES.includes(pet.cor)) setCor(pet.cor);
        else setCorCustom(pet.cor);
      }
      if (pet.localizacao?.coordinates && pet.enderecoLabel) {
        setLocal({
          latitude: pet.localizacao.coordinates[1],
          longitude: pet.localizacao.coordinates[0],
          label: pet.enderecoLabel,
        });
      }
      if (pet.dataOcorrencia) setData(new Date(pet.dataOcorrencia));
      if (pet.raca) { setRaca(pet.raca); setExpandido(true); }
      if (pet.porte) { setPorte(pet.porte); setExpandido(true); }
      if (pet.sexo) { setSexo(pet.sexo); setExpandido(true); }
      if (pet.castrado != null) { setCastrado(pet.castrado); setExpandido(true); }
      if (pet.coleira != null) { setColeira(pet.coleira); setExpandido(true); }
      if (pet.microchip != null) { setMicrochip(pet.microchip); setExpandido(true); }
      if (pet.caracteristicas) { setCaracteristicas(pet.caracteristicas); setExpandido(true); }
    });
  }, [editId]);

  const racasDisponiveis = especie === 'Gato' ? RACAS_GATO : RACAS_CACHORRO;
  const racasFiltradas   = racasDisponiveis.filter((r) =>
    r.toLowerCase().includes(racaQuery.toLowerCase())
  );
  const mostrarRacas = ['Cachorro', 'Gato'].includes(especie ?? '');

  // ─── Fotos ────────────────────────────────────────────────────────────────

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Permita o acesso à galeria nas configurações.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setFotos((prev) => [...prev, result.assets[0].uri]);
  }

  async function pickFromCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Permita o acesso à câmera nas configurações.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setFotos((prev) => [...prev, result.assets[0].uri]);
  }

  function handleAddPhoto() {
    if (fotos.length >= MAX_FOTOS) {
      Alert.alert('Limite atingido', `Máximo de ${MAX_FOTOS} fotos.`);
      return;
    }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancelar', 'Tirar foto', 'Escolher da galeria'], cancelButtonIndex: 0 },
        (i) => { if (i === 1) pickFromCamera(); else if (i === 2) pickFromGallery(); }
      );
    } else {
      Alert.alert('Adicionar foto', 'De onde você quer adicionar?', [
        { text: 'Câmera',  onPress: pickFromCamera },
        { text: 'Galeria', onPress: pickFromGallery },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  }

  // ─── Submit ───────────────────────────────────────────────────────────────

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
    if (!especie) return Alert.alert('Obrigatório', 'Selecione a espécie do pet.');
    if (!local)   return Alert.alert('Obrigatório', 'Marque onde você encontrou o pet.');
    if (!data)    return Alert.alert('Obrigatório', 'Informe a data em que encontrou.');

    setPublishing(true);
    try {
      const token = await getAccessToken();
      const fotosBase64 = await Promise.all(fotos.map(toBase64));

      const body = JSON.stringify({
        tipo: 'achado',
        especie,
        nome: nome.trim() || undefined,
        cor: corCustom.trim() || cor || undefined,
        raca: raca || undefined,
        porte: porte || undefined,
        sexo: sexo || undefined,
        castrado: castrado ?? undefined,
        coleira: coleira ?? undefined,
        microchip: microchip ?? undefined,
        caracteristicas: caracteristicas.trim() || undefined,
        localizacao: { coordinates: [local.longitude, local.latitude] },
        enderecoLabel: local.label,
        dataOcorrencia: data.toISOString(),
        fotos: fotosBase64,
      });

      const { response, data: resData } = await apiFetch(
        editId ? `/pets/${editId}` : '/pets',
        { method: editId ? 'PUT' : 'POST', headers: { Authorization: `Bearer ${token}` }, body }
      );

      if (!response.ok) {
        Alert.alert('Erro', resData.error ?? 'Tente novamente.');
        return;
      }

      Alert.alert(
        editId ? 'Salvo!' : 'Publicado! 🐾',
        editId ? 'As informações foram atualizadas.' : 'O pet foi cadastrado. O dono pode te encontrar agora!',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erro de conexão', 'Verifique sua internet e tente novamente.');
    } finally {
      setPublishing(false);
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>{editId ? 'Editar publicação' : 'Achei um pet'}</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* ── PARTE 1 ── */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Informações principais</Text>

            {/* Fotos */}
            <View style={styles.field}>
              <FieldLabel label={`Fotos do pet (${fotos.length}/${MAX_FOTOS})`} />
              <View style={styles.photosRow}>
                {fotos.map((uri, i) => (
                  <View key={i} style={styles.photoThumbWrap}>
                    <Image source={{ uri }} style={styles.photoThumb} />
                    <TouchableOpacity
                      style={styles.photoRemoveBadge}
                      onPress={() => setFotos((prev) => prev.filter((_, j) => j !== i))}
                    >
                      <Ionicons name="close" size={11} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
                {fotos.length < MAX_FOTOS && (
                  <TouchableOpacity style={styles.photoAdd} onPress={handleAddPhoto} activeOpacity={0.75}>
                    <Ionicons name="camera-outline" size={26} color="#AAAAAA" />
                    <Text style={styles.photoAddText}>Foto / Câmera</Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.photoHint}>Tire uma foto agora ou escolha da galeria — até 3 fotos</Text>
            </View>

            {/* Nome */}
            <View style={styles.field}>
              <FieldLabel label="Nome do pet" optional />
              <TextInput
                style={styles.input}
                placeholder="Você sabe o nome? Se sim, informe"
                placeholderTextColor="#BBBBBB"
                value={nome}
                onChangeText={setNome}
                autoCapitalize="words"
              />
            </View>

            {/* Espécie */}
            <View style={styles.field}>
              <FieldLabel label="Espécie *" />
              <ChipGroup options={ESPECIES} value={especie} onChange={setEspecie} />
            </View>

            {/* Cor */}
            <View style={styles.field}>
              <FieldLabel label="Cor predominante" optional />
              <ChipGroup options={CORES} value={cor} onChange={setCor} />
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                placeholder="Outra cor ou padrão..."
                placeholderTextColor="#BBBBBB"
                value={corCustom}
                onChangeText={setCorCustom}
              />
            </View>

            {/* Local */}
            <View style={styles.field}>
              <FieldLabel label="Onde você encontrou? *" />
              <TouchableOpacity
                style={[styles.rowBtn, local && styles.rowBtnFilled]}
                onPress={() => setShowMapa(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="map-outline" size={18} color={local ? '#E85D24' : '#AAAAAA'} />
                <Text style={[styles.rowBtnText, local && styles.rowBtnTextFilled]} numberOfLines={1}>
                  {local ? local.label : 'Marcar no mapa'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Data */}
            <View style={styles.field}>
              <FieldLabel label="Quando você encontrou? *" />
              <View style={styles.dateRow}>
                <TouchableOpacity
                  style={[styles.rowBtn, { flex: 1 }, data && styles.rowBtnFilled]}
                  onPress={() => setShowCalendario(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="calendar-outline" size={18} color={data ? '#E85D24' : '#AAAAAA'} />
                  <Text style={[styles.rowBtnText, data && styles.rowBtnTextFilled]}>
                    {data ? formatDate(data) : 'Selecionar data'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.hojeBtn} onPress={() => setData(new Date())} activeOpacity={0.8}>
                  <Text style={styles.hojeBtnText}>Hoje</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* ── PARTE 2 ── */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.expandHeader}
              onPress={() => setExpandido((v) => !v)}
              activeOpacity={0.75}
            >
              <View>
                <Text style={styles.sectionTitle}>Descrição completa</Text>
                <Text style={styles.expandSub}>Quanto mais detalhes, mais fácil encontrar o dono!</Text>
              </View>
              <Ionicons name={expandido ? 'chevron-up' : 'chevron-down'} size={20} color="#AAAAAA" />
            </TouchableOpacity>

            {expandido && (
              <View style={styles.expandBody}>
                {mostrarRacas && (
                  <View style={styles.field}>
                    <FieldLabel label="Raça" optional />
                    <TextInput
                      style={styles.input}
                      placeholder="Buscar raça..."
                      placeholderTextColor="#BBBBBB"
                      value={raca || racaQuery}
                      onChangeText={(t) => { setRacaQuery(t); setRaca(''); }}
                      onFocus={() => setRacaFocused(true)}
                      onBlur={() => setTimeout(() => setRacaFocused(false), 150)}
                    />
                    {racaFocused && racaQuery.length > 0 && racasFiltradas.length > 0 && (
                      <View style={styles.dropdown}>
                        {racasFiltradas.map((r) => (
                          <TouchableOpacity
                            key={r}
                            style={styles.dropdownItem}
                            onPress={() => { setRaca(r); setRacaQuery(''); setRacaFocused(false); }}
                          >
                            <Text style={styles.dropdownItemText}>{r}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.field}>
                  <FieldLabel label="Porte" optional />
                  <ChipGroup options={PORTES} value={porte} onChange={setPorte} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Sexo" optional />
                  <ChipGroup options={SEXOS} value={sexo} onChange={setSexo} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Parece castrado?" optional />
                  <Toggle value={castrado} onChange={setCastrado} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Estava com coleira?" optional />
                  <Toggle value={coleira} onChange={setColeira} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Tinha tag de microchip?" optional />
                  <Toggle value={microchip} onChange={setMicrochip} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Características únicas" optional />
                  <TextInput
                    style={[styles.input, styles.textarea]}
                    placeholder="Manchas, cicatrizes, comportamento, coleira com nome..."
                    placeholderTextColor="#BBBBBB"
                    value={caracteristicas}
                    onChangeText={setCaracteristicas}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>
              </View>
            )}
          </View>

          {/* Botão */}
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
                <Ionicons name={editId ? 'checkmark-outline' : 'search-outline'} size={20} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>{editId ? 'Salvar alterações' : 'Publicar achado'}</Text>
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

// ─── Estilos ──────────────────────────────────────────────────────────────────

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

  // Fotos
  photosRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  photoThumbWrap: { position: 'relative' },
  photoThumb: { width: 90, height: 90, borderRadius: 14 },
  photoRemoveBadge: {
    position: 'absolute', top: -6, right: -6,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: '#333333',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#F7F7F7',
  },
  photoAdd: {
    width: 90, height: 90, borderRadius: 14,
    backgroundColor: '#F5F5F5',
    borderWidth: 1.5, borderColor: '#E0E0E0', borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  photoAddText: { fontSize: 11, color: '#AAAAAA' },
  photoHint: { fontSize: 12, color: '#BBBBBB', marginTop: 2 },

  // Campos
  field: { gap: 6 },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#333333' },
  optional: {
    fontSize: 11, color: '#AAAAAA', backgroundColor: '#F5F5F5',
    paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6,
  },
  input: {
    height: 46, backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE',
    paddingHorizontal: 14, fontSize: 14, color: '#1A1A1A',
  },
  textarea: { height: 90, paddingTop: 12 },

  // Chips
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E0E0E0', backgroundColor: '#F7F7F7',
  },
  chipActive: { borderColor: '#E85D24', backgroundColor: '#FFF0EB' },
  chipText: { fontSize: 13, color: '#666666' },
  chipTextActive: { color: '#E85D24', fontWeight: '600' },

  // Botões de linha
  rowBtn: {
    height: 46, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE', paddingHorizontal: 14,
  },
  rowBtnFilled: { borderColor: '#E85D24', backgroundColor: '#FFF8F5' },
  rowBtnText: { fontSize: 14, color: '#AAAAAA', flex: 1 },
  rowBtnTextFilled: { color: '#E85D24', fontWeight: '500' },

  // Data
  dateRow: { flexDirection: 'row', gap: 10 },
  hojeBtn: {
    height: 46, paddingHorizontal: 18, borderRadius: 12,
    backgroundColor: '#E85D24', alignItems: 'center', justifyContent: 'center',
  },
  hojeBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  // Expand
  expandHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expandSub: { fontSize: 12, color: '#AAAAAA', marginTop: 2 },
  expandBody: { gap: 16, paddingTop: 4 },

  // Dropdown
  dropdown: {
    marginTop: 4, backgroundColor: '#FFFFFF', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
    maxHeight: 200, overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  dropdownItemText: { fontSize: 14, color: '#1A1A1A' },

  // Submit
  submitBtn: {
    height: 52, backgroundColor: '#0288D1', borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  // Modal calendário iOS
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  modalCancel: { fontSize: 14, color: '#AAAAAA' },
  modalConfirmBtn: {
    marginTop: 16, height: 50, backgroundColor: '#0288D1',
    borderRadius: 14, alignItems: 'center', justifyContent: 'center',
  },
  modalConfirmText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
