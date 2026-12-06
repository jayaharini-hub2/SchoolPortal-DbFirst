import { api } from '../api/client';
import { clearSession, saveSession } from '../auth/tokenStorage';
import type { AuthSession, RegisterPayload } from '../types';

/** Calls the /api/auth endpoints. */
export async function login(email: string, password: string): Promise<AuthSession> {
    const response = await api.post<AuthSession>('/auth/login', { email, password });
    saveSession(response.data);          // JWT goes into sessionStorage
    return response.data;
}

export async function register(account: RegisterPayload): Promise<void> {
    await api.post('/auth/register', account);
}

export function logout(): void {
    clearSession();
}
