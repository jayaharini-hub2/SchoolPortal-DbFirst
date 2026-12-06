import { clearSession, getSession, getToken, saveSession, STORAGE_KEY } from '../auth/tokenStorage';
import type { AuthSession } from '../types';

const inOneHour = () => new Date(Date.now() + 3600_000).toISOString();

const session = (overrides: Partial<AuthSession> = {}): AuthSession => ({
    token: 'abc.def.ghi', expiresAt: inOneHour(), userId: 1, name: 'Tina', email: 't@test.com', role: 'Teacher',
    ...overrides
});

describe('tokenStorage (sessionStorage)', () => {
    it('saves the session in sessionStorage and reads the token back', () => {
        // Arrange + Act
        saveSession(session());

        // Assert
        expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull();
        expect(localStorage.getItem(STORAGE_KEY)).toBeNull();     // NOT in localStorage
        expect(getToken()).toBe('abc.def.ghi');
        expect(getSession()?.role).toBe('Teacher');
    });

    it('treats an expired token as logged out and removes it', () => {
        saveSession(session({ expiresAt: new Date(Date.now() - 1000).toISOString() }));

        expect(getSession()).toBeNull();
        expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('treats broken JSON as logged out', () => {
        sessionStorage.setItem(STORAGE_KEY, '{not json');

        expect(getToken()).toBeNull();
    });

    it('clearSession() logs out', () => {
        saveSession(session());

        clearSession();

        expect(getSession()).toBeNull();
    });
});
