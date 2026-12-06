import { FormEvent, useState } from 'react';
import type { CourseForm } from '../types';

interface Props {
    initial: CourseForm;
    isEdit: boolean;
    saving: boolean;
    onSave: (form: CourseForm) => void;
    onCancel: () => void;
}

/** Add / edit form. Gets its starting values and callbacks from CoursesPage through PROPS. */
export function CourseFormPanel({ initial, isEdit, saving, onSave, onCancel }: Props) {
    const [form, setForm] = useState<CourseForm>(initial);

    const valid = form.code.trim() !== '' && form.title.trim() !== '' && form.credits >= 1 && form.credits <= 10;

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (valid) {
            onSave(form);
        }
    };

    return (
        <section className="form-panel" id="courseFormCard">
            <h2>{isEdit ? 'Edit course' : 'New course'}</h2>
            <form onSubmit={handleSubmit} noValidate>
                <div className="form-grid">
                    <div className="field">
                        <label htmlFor="code">Code</label>
                        <input className="input" id="code" maxLength={20} placeholder="CS101"
                               value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
                    </div>
                    <div className="field">
                        <label htmlFor="title">Title</label>
                        <input className="input" id="title" maxLength={150} placeholder="Introduction to Programming"
                               value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                    </div>
                    <div className="field">
                        <label htmlFor="credits">Credits <span className="hint">(1–10)</span></label>
                        <input className="input" id="credits" type="number" min={1} max={10}
                               value={form.credits}
                               onChange={e => setForm({ ...form, credits: Number(e.target.value) })} />
                    </div>
                    <div className="field span-all">
                        <label htmlFor="description">Description <span className="hint">(optional)</span></label>
                        <textarea className="textarea" id="description" rows={2} maxLength={1000}
                                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                    </div>
                </div>
                <div className="form-actions">
                    <button className="btn btn-primary" id="saveCourseBtn" type="submit" disabled={!valid || saving}>
                        {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add course'}
                    </button>
                    <button className="btn btn-secondary" id="cancelCourseBtn" type="button" onClick={onCancel}>
                        Cancel
                    </button>
                </div>
            </form>
        </section>
    );
}
