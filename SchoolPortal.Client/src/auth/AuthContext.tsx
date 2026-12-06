import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import * as authService from '../services/authService';
import { getSession } from './tokenStorage';
import type { AuthSession } from '../types';

/**
 * React CONTEXT that shares "who is logged in" with every component,
 * without passing props down through each level.
 */
interface AuthContextValue {
    user: AuthSession | null;
    isTeacher: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    // Start with whatever is already in sessionStorage (e.g. after a page refresh)
    const [user, setUser] = useState<AuthSession | null>(() => getSession());

    const login = useCallback(async (email: string, password: string) => {
        const session = await authService.login(email, password);
        setUser(session);
    }, []);

    const logout = useCallback(() => {
        authService.logout();
        setUser(null);
    }, []);

    const value = useMemo<AuthContextValue>(() => ({
        user,
        isTeacher: user?.role === 'Teacher',
        login,
        logout
    }), [user, login, logout]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Hook: const { user, isTeacher, login, logout } = useAuth(); */
export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used inside <AuthProvider>.');
    }
    return context;
}
