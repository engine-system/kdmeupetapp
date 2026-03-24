import { API_BASE_URL } from '@/constants/api';
import { clearSession, getAccessToken, getRefreshToken, saveSession } from '@/services/auth.storage';
import { router } from 'expo-router';

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  console.log('[API] Access token expirado — tentando renovar...');

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok) {
    console.log('[API] Refresh token inválido — encerrando sessão');
    await clearSession();
    router.replace('/(auth)/login');
    return null;
  }

  const data = await response.json();
  await saveSession(data.accessToken, data.refreshToken, data.user);
  console.log('[API] Tokens renovados com sucesso');
  return data.accessToken;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${path}`;
  const method = options.method ?? 'GET';

  console.log(`[API] → ${method} ${url}`);

  const token = await getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const response = await fetch(url, { ...options, headers });
  const data = await response.json();

  console.log(`[API] ← ${response.status} ${url}`, data);

  // Token expirado → tenta renovar e refaz a requisição
  if (response.status === 401 && data?.error === 'Token expirado') {
    const newToken = await refreshAccessToken();
    if (!newToken) return { response, data };

    headers['Authorization'] = `Bearer ${newToken}`;
    const retryResponse = await fetch(url, { ...options, headers });
    const retryData = await retryResponse.json();

    console.log(`[API] ↩ retry ${retryResponse.status} ${url}`, retryData);
    return { response: retryResponse, data: retryData };
  }

  return { response, data };
}
