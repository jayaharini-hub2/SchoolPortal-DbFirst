import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { getErrorMessage } from '../utils/apiError';

export function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Component STATE: React re-renders the form whenever one of these changes
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const justRegistered = searchParams.get('registered') === '1';

    // Already logged in? Go straight to the courses page.
    if (user) {
        return <Navigate to="/courses" replace />;
    }

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email.trim(), password);
            navigate('/courses');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout lead="Every course on offer, with codes, credits and who teaches them.">
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <h2>Log in</h2>
                <p className="sub">Use the email you registered with.</p>

                {justRegistered && !error && (
                    <div className="notice notice-success" id="loginInfo" role="status">Account created. Please log in.</div>
                )}
                {error && <div className="notice notice-error" id="loginError" role="alert">{error}</div>}

                <div className="field">
                    <label htmlFor="email">Email</label>
                    <input className="input" id="email" type="email" autoComplete="username" required
                           value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div className="field">
                    <label htmlFor="password">Password</label>
                    <input className="input" id="password" type="password" autoComplete="current-password" required
                           value={password} onChange={e => setPassword(e.target.value)} />
                </div>

                <button className="btn btn-primary btn-block" id="loginBtn" type="submit"
                        disabled={loading || !email || !password}>
                    {loading ? 'Logging in…' : 'Log in'}
                </button>

                <p className="auth-switch">
                    New here? <Link to="/register" id="goToRegister">Create an account</Link>
                </p>
            </form>
        </AuthLayout>
    );
}
