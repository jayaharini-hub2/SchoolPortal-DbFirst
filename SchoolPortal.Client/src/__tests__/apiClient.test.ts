import { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from 'axios';
import { attachToken, handleAuthError } from '../api/client';
import { getSession } from '../auth/tokenStorage';
import { loginAs } from '../test/helpers';
import { redirectToLogin } from '../utils/navigation';

// Replace the real redirect with a Jest mock function (jsdom can't navigate)
jest.mock('../utils/navigation', () => ({ redirectToLogin: jest.fn() }));

const newConfig = (url = '/courses'): InternalAxiosRequestConfig => ({ url, headers: new AxiosHeaders() });

function errorWithStatus(status: number, url: string): AxiosError {
    const config = newConfig(url);
    return new AxiosError('failed', String(status), config, undefined,
        { status, statusText: '', headers: {}, config, data: {} });
}

describe('Axios interceptors', () => {
    afterEach(() => jest.clearAllMocks());

    it('REQUEST: adds "Authorization: Bearer <token>" when logged in', () => {
        loginAs('Teacher');

        const config = attachToken(newConfig());

        expect(config.headers.get('Authorization')).toBe('Bearer fake-jwt');
    });

    it('REQUEST: sends no Authorization header when logged out', () => {
        const config = attachToken(newConfig());

        expect(config.headers.has('Authorization')).toBe(false);
    });

    it('RESPONSE: a 401 clears the session and redirects to /login', async () => {
        loginAs('Teacher');

        await expect(handleAuthError(errorWithStatus(401, '/courses'))).rejects.toBeInstanceOf(AxiosError);

        expect(getSession()).toBeNull();
        expect(redirectToLogin).toHaveBeenCalledTimes(1);
    });

    it('RESPONSE: a 401 from the login call itself does NOT redirect (it just means wrong password)', async () => {
        await expect(handleAuthError(errorWithStatus(401, '/auth/login'))).rejects.toBeDefined();

        expect(redirectToLogin).not.toHaveBeenCalled();
    });

    it('RESPONSE: other errors (e.g. 500) are passed on without logging out', async () => {
        loginAs('Student');

        await expect(handleAuthError(errorWithStatus(500, '/courses'))).rejects.toBeDefined();

        expect(getSession()).not.toBeNull();
        expect(redirectToLogin).not.toHaveBeenCalled();
    });
});
