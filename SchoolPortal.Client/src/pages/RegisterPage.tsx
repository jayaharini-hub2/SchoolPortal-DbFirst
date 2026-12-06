import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import * as authService from '../services/authService';
import { getErrorMessage } from '../utils/apiError';
import type { Role } from '../types';

interface RegisterForm {
    name: string;
    dateOfBirth: string;      // "yyyy-MM-dd" straight from <input type="date">
    designation: Role;
    email: string;
    password: string;
    confirmPassword: string;
}

const today = new Date().toISOString().slice(0, 10);

export function RegisterPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState<RegisterForm>({
        name: '', dateOfBirth: '', designation: 'Student', email: '', password: '', confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    /** Updates one field of the form object (keeps the others). */
    const update = <K extends keyof RegisterForm>(field: K, value: RegisterForm[K]) =>
        setForm(previous => ({ ...previous, [field]: value }));

    const passwordsMismatch = form.confirmPassword.length > 0 && form.password !== form.confirmPassword;
    const canSubmit = form.name.trim().length >= 2 && form.dateOfBirth && form.email && form.password.length >= 6
        && form.confirmPassword && !passwordsMismatch && !loading;

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');

        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);
        try {
            await authService.register({
                name: form.name.trim(),
                dateOfBirth: form.dateOfBirth,
                designation: form.designation,
                email: form.email.trim(),
                password: form.password
            });
            navigate('/login?registered=1');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout lead="Create an account to see the course list. Teachers can also manage it.">
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <h2>Create account</h2>
                <p className="sub">It takes less than a minute.</p>

                {error && <div className="notice notice-error" id="registerError" role="alert">{error}</div>}

                <div className="field">
                    <span className="field-label">I am a</span>
                    <div className="role-picker" role="radiogroup" aria-label="I am a">
                        {(['Student', 'Teacher'] as Role[]).map(role => (
                            <label key={role} className={`role-option ${form.designation === role ? 'selected' : ''}`}>
                                <input type="radio" name="designation" id={`role${role}`} value={role}
                                       checked={form.designation === role}
                                       onChange={() => update('designation', role)} />
                                <strong>{role}</strong>
                                <span>{role === 'Student' ? 'View courses' : 'Manage courses'}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="field">
                    <label htmlFor="name">Full name</label>
                    <input className="input" id="name" type="text" autoComplete="name" maxLength={100}
                           value={form.name} onChange={e => update('name', e.target.value)} />
                </div>

                <div className="field-row">
                    <div className="field">
                        <label htmlFor="dob">Date of birth</label>
                        <input className="input" id="dob" type="date" max={today}
                               value={form.dateOfBirth} onChange={e => update('dateOfBirth', e.target.value)} />
                    </div>
                    <div className="field">
                        <label htmlFor="regEmail">Email</label>
                        <input className="input" id="regEmail" type="email" autoComplete="email"
                               value={form.email} onChange={e => update('email', e.target.value)} />
                    </div>
                </div>

                <div className="field-row">
                    <div className="field">
                        <label htmlFor="regPassword">Password <span className="hint">(6+ characters)</span></label>
                        <input className="input" id="regPassword" type="password" autoComplete="new-password"
                               value={form.password} onChange={e => update('password', e.target.value)} />
                    </div>
                    <div className="field">
                        <label htmlFor="confirmPassword">Confirm password</label>
                        <input className="input" id="confirmPassword" type="password" autoComplete="new-password"
                               value={form.confirmPassword} onChange={e => update('confirmPassword', e.target.value)} />
                        {passwordsMismatch && <span className="field-error">Passwords don't match</span>}
                    </div>
                </div>

                <button className="btn btn-primary btn-block" id="registerBtn" type="submit" disabled={!canSubmit}>
                    {loading ? 'Creating account…' : 'Create account'}
                </button>

                <p className="auth-switch">
                    Already registered? <Link to="/login">Log in</Link>
                </p>
            </form>
        </AuthLayout>
    );
}
