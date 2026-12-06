import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

function initials(name: string): string {
    return name
        .split(' ')
        .filter(part => part.length > 0)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join('');
}

/** Top bar: shown only when logged in. */
export function NavBar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    if (!user) {
        return null;
    }

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="topbar">
            <Link className="topbar-brand" to="/courses">
                <span className="brand-mark" aria-hidden="true">SP</span>
                School Portal
            </Link>
            <div className="topbar-user">
                <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
                <span className="topbar-name" id="navUserName">{user.name}</span>
                <span id="navRole" className={`role-chip ${user.role === 'Teacher' ? 'role-teacher' : 'role-student'}`}>
                    {user.role}
                </span>
                <button className="btn btn-quiet-light" id="logoutBtn" type="button" onClick={handleLogout}>
                    Log out
                </button>
            </div>
        </header>
    );
}
