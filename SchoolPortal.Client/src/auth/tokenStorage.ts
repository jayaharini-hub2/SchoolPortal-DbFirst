import type { AuthSession } from '../types';

/**
 * Keeps the logged-in session (JWT + name + role) in SESSION STORAGE.
 *  - survives a page refresh
 *  - is cleared when the browser tab is closed
 *  - each tab has its own login
 * Everything else in the app uses these functions, so switching to localStorage
 * would only mean changing this one file.
 */
export const STORAGE_KEY = 'schoolPortal.auth';

export function saveSession(session: AuthSession): void {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
    sessionStorage.removeItem(STORAGE_KEY);
}

/** Returns the session, or null if there is none, it is broken, or the token has expired. */
export function getSession(): AuthSession | null {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
        return null;
    }
    try {
        const session = JSON.parse(raw) as AuthSession;
        if (!session.token || (session.expiresAt && new Date(session.expiresAt) <= new Date())) {
            clearSession();
            return null;
        }
        return session;
    } catch {
        clearSession();
        return null;
    }
}

export function getToken(): string | null {
    return getSession()?.token ?? null;
}
