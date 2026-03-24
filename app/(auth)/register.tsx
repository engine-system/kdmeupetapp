import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { KdMeuPetLogo } from '@/components/KdMeuPetLogo';
import { saveSession } from '@/services/auth.storage';
import { apiFetch } from '@/services/api';

const MORADIA_OPTIONS = [
  { label: 'Casa', value: 'casa' },
  { label: 'Apartamento', value: 'apartamento' },
  { label: 'Sítio', value: 'sitio' },
  { label: 'Outro', value: 'outro' },
] as const;

type MoradiaValue = (typeof MORADIA_OPTIONS)[number]['value'];

interface FormErrors {
  nome?: string;
  email?: string;
  senha?: string;
  confirmaSenha?: string;
}

function validate(fields: {
  nome: string;
  email: string;
  senha: string;
  confirmaSenha: string;
}): FormErrors {
  const errors: FormErrors = {};
  if (fields.nome.trim().length < 2) errors.nome = 'Nome deve ter ao menos 2 caracteres';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errors.email = 'E-mail inválido';
  if (fields.senha.length < 6) errors.senha = 'Senha deve ter ao menos 6 caracteres';
  if (fields.senha !== fields.confirmaSenha) errors.confirmaSenha = 'As senhas não coincidem';
  return errors;
}

export default function Register() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmaSenha, setConfirmaSenha] = useState('');
  const [telefone, setTelefone] = useState('');
  const [tipMoradia, setTipMoradia] = useState<MoradiaValue | null>(null);
  const [coordenadas, setCoordenadas] = useState<[number, number] | null>(null);
  const [enderecoLabel, setEnderecoLabel] = useState<string | null>(null);

  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [confirmaVisivel, setConfirmaVisivel] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);

  async function handleGetLocation() {
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Permita o acesso à localização nas configurações.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoordenadas([loc.coords.longitude, loc.coords.latitude]);

      const [place] = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      if (place) {
        const partes = [place.street, place.district ?? place.subregion].filter(Boolean);
        setEnderecoLabel(partes.join(', ') || place.city || 'Localização obtida');
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível obter sua localização. Tente novamente.');
    } finally {
      setLoadingLocation(false);
    }
  }

  async function handleSubmit() {
    const erros = validate({ nome, email, senha, confirmaSenha });
    setErrors(erros);
    if (Object.keys(erros).length > 0) return;

    if (!coordenadas) {
      Alert.alert('Localização necessária', 'Toque em "Usar minha localização" para continuar.');
      return;
    }

    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        nome,
        email,
        senha,
        localizacao: { coordinates: coordenadas },
      };
      if (telefone.trim()) body.telefone = telefone.trim();
      if (tipMoradia) body.tipMoradia = tipMoradia;

      const { response, data } = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        Alert.alert('Erro ao cadastrar', data.error ?? 'Tente novamente.');
        return;
      }

      await saveSession(data.accessToken, data.refreshToken, data.user);
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Erro de conexão', 'Verifique sua internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <KdMeuPetLogo size={72} />
            <Text style={styles.title}>Criar conta</Text>
            <Text style={styles.subtitle}>Encontre, adote ou doe com segurança</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Nome */}
            <View style={styles.field}>
              <Text style={styles.label}>Nome completo *</Text>
              <TextInput
                style={[styles.input, errors.nome && styles.inputError]}
                placeholder="João Silva"
                placeholderTextColor="#AAAAAA"
                value={nome}
                onChangeText={setNome}
                autoCapitalize="words"
                returnKeyType="next"
              />
              {errors.nome && <Text style={styles.errorText}>{errors.nome}</Text>}
            </View>

            {/* Email */}
            <View style={styles.field}>
              <Text style={styles.label}>E-mail *</Text>
              <TextInput
                style={[styles.input, errors.email && styles.inputError]}
                placeholder="joao@email.com"
                placeholderTextColor="#AAAAAA"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
              />
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
            </View>

            {/* Senha */}
            <View style={styles.field}>
              <Text style={styles.label}>Senha *</Text>
              <View style={[styles.input, styles.inputRow, errors.senha && styles.inputError]}>
                <TextInput
                  style={styles.inputInner}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor="#AAAAAA"
                  value={senha}
                  onChangeText={setSenha}
                  secureTextEntry={!senhaVisivel}
                  returnKeyType="next"
                />
                <Pressable onPress={() => setSenhaVisivel((v) => !v)} style={styles.eyeBtn}>
                  <Text style={styles.eyeIcon}>{senhaVisivel ? '🙈' : '👁️'}</Text>
                </Pressable>
              </View>
              {errors.senha && <Text style={styles.errorText}>{errors.senha}</Text>}
            </View>

            {/* Confirmar senha */}
            <View style={styles.field}>
              <Text style={styles.label}>Confirmar senha *</Text>
              <View
                style={[styles.input, styles.inputRow, errors.confirmaSenha && styles.inputError]}
              >
                <TextInput
                  style={styles.inputInner}
                  placeholder="Repita a senha"
                  placeholderTextColor="#AAAAAA"
                  value={confirmaSenha}
                  onChangeText={setConfirmaSenha}
                  secureTextEntry={!confirmaVisivel}
                  returnKeyType="next"
                />
                <Pressable onPress={() => setConfirmaVisivel((v) => !v)} style={styles.eyeBtn}>
                  <Text style={styles.eyeIcon}>{confirmaVisivel ? '🙈' : '👁️'}</Text>
                </Pressable>
              </View>
              {errors.confirmaSenha && (
                <Text style={styles.errorText}>{errors.confirmaSenha}</Text>
              )}
            </View>

            {/* Telefone */}
            <View style={styles.field}>
              <Text style={styles.label}>Telefone (opcional)</Text>
              <TextInput
                style={styles.input}
                placeholder="(11) 99999-9999"
                placeholderTextColor="#AAAAAA"
                value={telefone}
                onChangeText={setTelefone}
                keyboardType="phone-pad"
                returnKeyType="next"
              />
            </View>

            {/* Tipo de moradia */}
            <View style={styles.field}>
              <Text style={styles.label}>Tipo de moradia (opcional)</Text>
              <View style={styles.moradiaRow}>
                {MORADIA_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.moradiaChip,
                      tipMoradia === opt.value && styles.moradiaChipActive,
                    ]}
                    onPress={() => setTipMoradia(tipMoradia === opt.value ? null : opt.value)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.moradiaChipText,
                        tipMoradia === opt.value && styles.moradiaChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Localização */}
            <View style={styles.field}>
              <Text style={styles.label}>Localização *</Text>
              <TouchableOpacity
                style={[styles.locationBtn, coordenadas && styles.locationBtnDone]}
                onPress={handleGetLocation}
                activeOpacity={0.8}
                disabled={loadingLocation}
              >
                {loadingLocation ? (
                  <ActivityIndicator color="#E85D24" />
                ) : (
                  <Text
                    style={[styles.locationBtnText, coordenadas && styles.locationBtnTextDone]}
                  >
                    {coordenadas ? '📍 Localização obtida' : '📍 Usar minha localização'}
                  </Text>
                )}
              </TouchableOpacity>
              {enderecoLabel && (
                <Text style={styles.enderecoText}>{enderecoLabel}</Text>
              )}
            </View>
          </View>

          {/* Botão cadastrar */}
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitBtnText}>Criar conta</Text>
            )}
          </TouchableOpacity>

          {/* Link login */}
          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Já tem uma conta? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.loginLink}>Entrar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scroll: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    gap: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1A1A1A',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#888888',
    textAlign: 'center',
  },
  form: {
    gap: 16,
    marginBottom: 24,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
  },
  input: {
    height: 50,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#1A1A1A',
    backgroundColor: '#FAFAFA',
  },
  inputError: {
    borderColor: '#E85D24',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
  },
  inputInner: {
    flex: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#1A1A1A',
  },
  eyeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  eyeIcon: {
    fontSize: 18,
  },
  errorText: {
    fontSize: 12,
    color: '#E85D24',
    marginTop: 2,
  },
  moradiaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  moradiaChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    backgroundColor: '#FAFAFA',
  },
  moradiaChipActive: {
    borderColor: '#E85D24',
    backgroundColor: '#FFF5F0',
  },
  moradiaChipText: {
    fontSize: 14,
    color: '#666666',
  },
  moradiaChipTextActive: {
    color: '#E85D24',
    fontWeight: '600',
  },
  locationBtn: {
    height: 50,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
  },
  locationBtnDone: {
    borderColor: '#4CAF50',
    backgroundColor: '#F1FBF1',
  },
  locationBtnText: {
    fontSize: 15,
    color: '#E85D24',
    fontWeight: '500',
  },
  locationBtnTextDone: {
    color: '#388E3C',
  },
  enderecoText: {
    fontSize: 13,
    color: '#388E3C',
    marginTop: 4,
    paddingHorizontal: 2,
  },
  submitBtn: {
    height: 52,
    backgroundColor: '#E85D24',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    fontSize: 14,
    color: '#888888',
  },
  loginLink: {
    fontSize: 14,
    color: '#E85D24',
    fontWeight: '600',
  },
});
