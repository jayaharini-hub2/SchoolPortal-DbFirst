/**
 * Full page redirect to the login page (used by the Axios 401 interceptor,
 * which lives outside React and can't use React Router's navigate()).
 * Kept in its own module so Jest tests can mock it.
 */
export function redirectToLogin(): void {
    window.location.assign('/login');
}
