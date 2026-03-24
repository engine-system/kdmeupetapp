import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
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

const PORTES = ['Pequeno', 'Médio', 'Grande'] as const;
const SEXOS = ['Macho', 'Fêmea', 'Não sei'] as const;
const MAX_FOTOS = 3;

function formatDate(d: Date) {
  return d.toLocaleDateString('pt-BR');
}

// ─── Componentes auxiliares ───────────────────────────────────────────────────

function SectionTitle({ label }: { label: string }) {
  return <Text style={styles.sectionTitle}>{label}</Text>;
}

function FieldLabel({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <View style={styles.fieldLabelRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {optional && <Text style={styles.optional}>opcional</Text>}
    </View>
  );
}

function ChipGroup<T extends string>({
  options, value, onChange,
}: {
  options: readonly T[];
  value: T | null;
  onChange: (v: T) => void;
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

export default function PerdiMeuPet() {
  const { id: editId } = useLocalSearchParams<{ id?: string }>();

  // Parte 1
  const [fotos, setFotos] = useState<string[]>([]);
  const [nome, setNome] = useState('');
  const [especie, setEspecie] = useState<Especie | null>(null);
  const [cor, setCor] = useState<string | null>(null);
  const [corCustom, setCorCustom] = useState('');
  const [localVisto, setLocalVisto] = useState<LocationResult | null>(null);
  const [showMapa, setShowMapa] = useState(false);
  const [data, setData] = useState<Date | null>(null);
  const [showCalendario, setShowCalendario] = useState(false);
  const [tempData, setTempData] = useState(new Date());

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
        setLocalVisto({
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
  const racasFiltradas = racasDisponiveis.filter((r) =>
    r.toLowerCase().includes(racaQuery.toLowerCase())
  );
  const mostrarRacas = ['Cachorro', 'Gato'].includes(especie ?? '');

  async function handlePickImage() {
    if (fotos.length >= MAX_FOTOS) {
      Alert.alert('Limite atingido', `Você pode adicionar no máximo ${MAX_FOTOS} fotos.`);
      return;
    }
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

  function handleRemovePhoto(index: number) {
    setFotos((prev) => prev.filter((_, i) => i !== index));
  }

  const [publishing, setPublishing] = useState(false);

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
    if (!nome.trim()) return Alert.alert('Campo obrigatório', 'Informe o nome do pet.');
    if (!especie) return Alert.alert('Campo obrigatório', 'Selecione a espécie.');
    if (!localVisto) return Alert.alert('Campo obrigatório', 'Informe onde foi visto por último.');
    if (!data) return Alert.alert('Campo obrigatório', 'Informe a data do desaparecimento.');

    setPublishing(true);
    try {
      const token = await getAccessToken();
      const fotosBase64 = await Promise.all(fotos.map(toBase64));

      const body = JSON.stringify({
        tipo: 'perdido',
        especie,
        nome: nome.trim(),
        cor: corCustom.trim() || cor,
        raca: raca || undefined,
        porte: porte || undefined,
        sexo: sexo || undefined,
        castrado: castrado ?? undefined,
        coleira: coleira ?? undefined,
        microchip: microchip ?? undefined,
        caracteristicas: caracteristicas.trim() || undefined,
        localizacao: { coordinates: [localVisto.longitude, localVisto.latitude] },
        enderecoLabel: localVisto.label,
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
        editId ? 'Salvo!' : 'Publicado!',
        editId ? 'As informações foram atualizadas.' : 'O alerta foi publicado com sucesso.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Erro de conexão', 'Verifique sua internet e tente novamente.');
    } finally {
      setPublishing(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>{editId ? 'Editar publicação' : 'Perdi meu pet'}</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* ── PARTE 1 ── */}
          <View style={styles.card}>
            <SectionTitle label="Informações principais" />

            {/* Fotos */}
            <View style={styles.field}>
              <FieldLabel label={`Fotos do pet (${fotos.length}/${MAX_FOTOS})`} />
              <View style={styles.photosRow}>
                {fotos.map((uri, i) => (
                  <View key={i} style={styles.photoThumbWrap}>
                    <Image source={{ uri }} style={styles.photoThumb} />
                    <TouchableOpacity
                      style={styles.photoRemoveBadge}
                      onPress={() => handleRemovePhoto(i)}
                    >
                      <Ionicons name="close" size={11} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
                {fotos.length < MAX_FOTOS && (
                  <TouchableOpacity style={styles.photoAdd} onPress={handlePickImage} activeOpacity={0.75}>
                    <Ionicons name="camera-outline" size={26} color="#AAAAAA" />
                    <Text style={styles.photoAddText}>Adicionar</Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.photoHint}>
                Adicione até 3 fotos — frente, lado e detalhes ajudam muito!
              </Text>
            </View>

            {/* Nome */}
            <View style={styles.field}>
              <FieldLabel label="Nome do pet" />
              <TextInput
                style={styles.input}
                placeholder="Ex: Thor, Mel, Bolinha..."
                placeholderTextColor="#BBBBBB"
                value={nome}
                onChangeText={setNome}
                autoCapitalize="words"
              />
            </View>

            {/* Espécie */}
            <View style={styles.field}>
              <FieldLabel label="Espécie" />
              <ChipGroup options={ESPECIES} value={especie} onChange={setEspecie} />
            </View>

            {/* Cor */}
            <View style={styles.field}>
              <FieldLabel label="Cor predominante" />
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
              <FieldLabel label="Último local visto" />
              <TouchableOpacity
                style={[styles.dateBtn, localVisto && styles.dateBtnFilled]}
                onPress={() => setShowMapa(true)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="map-outline"
                  size={18}
                  color={localVisto ? '#E85D24' : '#AAAAAA'}
                />
                <Text
                  style={[styles.dateBtnText, localVisto && styles.dateBtnTextFilled]}
                  numberOfLines={1}
                >
                  {localVisto ? localVisto.label : 'Selecionar no mapa'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Data */}
            <View style={styles.field}>
              <FieldLabel label="Data do desaparecimento" />
              <View style={styles.dateRow}>
                <TouchableOpacity
                  style={[styles.dateBtn, data && styles.dateBtnFilled]}
                  onPress={() => setShowCalendario(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color={data ? '#E85D24' : '#AAAAAA'}
                  />
                  <Text style={[styles.dateBtnText, data && styles.dateBtnTextFilled]}>
                    {data ? formatDate(data) : 'Selecionar data'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.hojeBtn}
                  onPress={() => setData(new Date())}
                  activeOpacity={0.8}
                >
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
                <Text style={styles.expandSub}>Quanto mais detalhes, melhor!</Text>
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
                  <FieldLabel label="É castrado?" optional />
                  <Toggle value={castrado} onChange={setCastrado} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Estava com coleira?" optional />
                  <Toggle value={coleira} onChange={setColeira} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Tem microchip?" optional />
                  <Toggle value={microchip} onChange={setMicrochip} />
                </View>

                <View style={styles.field}>
                  <FieldLabel label="Características únicas" optional />
                  <TextInput
                    style={[styles.input, styles.textarea]}
                    placeholder="Manchas, cicatrizes, comportamento especial..."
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
                <Ionicons name={editId ? 'checkmark-outline' : 'megaphone-outline'} size={20} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>{editId ? 'Salvar alterações' : 'Publicar alerta'}</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Mapa */}
      <LocationPicker
        visible={showMapa}
        onClose={() => setShowMapa(false)}
        onConfirm={(result) => { setLocalVisto(result); setShowMapa(false); }}
      />

      {/* Calendário — modal iOS / inline Android */}
      {showCalendario && Platform.OS === 'android' && (
        <DateTimePicker
          value={tempData}
          mode="date"
          maximumDate={new Date()}
          onChange={(_, d) => {
            setShowCalendario(false);
            if (d) setData(d);
          }}
        />
      )}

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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#F5F5F5',
    alignItems: 'center', justifyContent: 'center',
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

  // Data
  dateRow: { flexDirection: 'row', gap: 10 },
  dateBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    height: 46, backgroundColor: '#F7F7F7', borderRadius: 12,
    borderWidth: 1, borderColor: '#EEEEEE', paddingHorizontal: 14,
  },
  dateBtnFilled: { borderColor: '#E85D24', backgroundColor: '#FFF8F5' },
  dateBtnText: { fontSize: 14, color: '#AAAAAA' },
  dateBtnTextFilled: { color: '#E85D24', fontWeight: '500' },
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
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, height: 52, backgroundColor: '#E85D24', borderRadius: 16, marginTop: 4,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  // Modal calendário iOS
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end',
  },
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
    marginTop: 16, height: 50, backgroundColor: '#E85D24',
    borderRadius: 14, alignItems: 'center', justifyContent: 'center',
  },
  modalConfirmText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
