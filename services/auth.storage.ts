import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ACCESS_TOKEN: 'auth_access_token',
  REFRESH_TOKEN: 'auth_refresh_token',
  USER: 'auth_user',
} as const;

export interface StoredUser {
  _id: string;
  nome: string;
  email: string;
  fotoPerfil?: string;
  tipMoradia?: string;
  status: string;
  createdAt: string;
}

export async function saveSession(
  accessToken: string,
  refreshToken: string,
  user: StoredUser
) {
  await AsyncStorage.multiSet([
    [KEYS.ACCESS_TOKEN, accessToken],
    [KEYS.REFRESH_TOKEN, refreshToken],
    [KEYS.USER, JSON.stringify(user)],
  ]);
}

export async function getAccessToken() {
  return AsyncStorage.getItem(KEYS.ACCESS_TOKEN);
}

export async function getRefreshToken() {
  return AsyncStorage.getItem(KEYS.REFRESH_TOKEN);
}

export async function getUser(): Promise<StoredUser | null> {
  const raw = await AsyncStorage.getItem(KEYS.USER);
  if (!raw) return null;
  try { return JSON.parse(raw) as StoredUser; } catch { return null; }
}

export async function clearSession() {
  await AsyncStorage.multiRemove([KEYS.ACCESS_TOKEN, KEYS.REFRESH_TOKEN, KEYS.USER]);
}
