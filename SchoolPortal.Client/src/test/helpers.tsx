import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { AuthProvider } from '../auth/AuthContext';
import { saveSession } from '../auth/tokenStorage';
import type { Role } from '../types';

/** Pretends a user is logged in by writing a session into sessionStorage. */
export function loginAs(role: Role, name = `${role} User`): void {
    saveSession({
        token: 'fake-jwt',
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        userId: 1,
        name,
        email: `${role.toLowerCase()}@test.com`,
        role
    });
}

/** Renders the whole app (routes + auth) starting at the given URL. MemoryRouter = a router without a real browser URL bar. */
export function renderApp(startUrl: string) {
    return render(
        <MemoryRouter initialEntries={[startUrl]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AuthProvider>
                <App />
            </AuthProvider>
        </MemoryRouter>
    );
}

/** Builds an error shaped like the ones Axios throws, so getErrorMessage() treats it as an HTTP error. */
export function httpError(status: number, data?: unknown) {
    return Object.assign(new Error(`Request failed with status code ${status}`), {
        isAxiosError: true,
        response: { status, data }
    });
}

/** An Axios error with no response at all (server down / network error). */
export function networkError() {
    return Object.assign(new Error('Network Error'), { isAxiosError: true, response: undefined });
}
