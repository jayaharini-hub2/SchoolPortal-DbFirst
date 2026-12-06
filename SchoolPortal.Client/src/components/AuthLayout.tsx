import { ReactNode } from 'react';

/** Split screen used by the Login and Register pages: brand panel on the left, form on the right. */
export function AuthLayout({ lead, children }: { lead: string; children: ReactNode }) {
    return (
        <div className="auth">
            <aside className="auth-brand">
                <span className="brand-mark" aria-hidden="true">SP</span>
                <div>
                    <h1 className="auth-title">School Portal</h1>
                    <p className="auth-lead">{lead}</p>
                </div>
                <div className="auth-roles">
                    <div><span className="role-chip role-student">Student</span> Browse the course list</div>
                    <div><span className="role-chip role-teacher">Teacher</span> Add, edit and remove courses</div>
                </div>
            </aside>
            <section className="auth-main">{children}</section>
        </div>
    );
}
