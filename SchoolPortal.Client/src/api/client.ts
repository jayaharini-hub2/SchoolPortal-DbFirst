import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { clearSession, getToken } from '../auth/tokenStorage';
import { redirectToLogin } from '../utils/navigation';

/**
 * One Axios instance for the whole app.
 * baseURL is relative ("/api") because IIS Express serves the React app and the API together.
 */
export const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' }
});

/**
 * REQUEST interceptor: adds "Authorization: Bearer <token>" (read from sessionStorage)
 * to every call, so no page has to remember to do it.
 */
export function attachToken(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
    const token = getToken();
    if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
}

/**
 * RESPONSE interceptor: a 401 means the token is missing or expired.
 * Clear the session and send the user to the login page.
 * (A 401 from the login call itself just means "wrong password" - leave that to the page.)
 */
export function handleAuthError(error: AxiosError): Promise<never> {
    const isLoginCall = error.config?.url?.includes('/auth/login') ?? false;

    if (error.response?.status === 401 && !isLoginCall) {
        clearSession();
        redirectToLogin();
    }
    return Promise.reject(error);
}

api.interceptors.request.use(attachToken);
api.interceptors.response.use(response => response, handleAuthError);
