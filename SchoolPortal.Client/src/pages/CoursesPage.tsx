import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { CourseFormPanel } from '../components/CourseFormPanel';
import * as courseService from '../services/courseService';
import { getErrorMessage } from '../utils/apiError';
import type { Course, CourseForm } from '../types';

const EMPTY_FORM: CourseForm = { code: '', title: '', description: '', credits: 3 };
const CREDIT_SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * Courses page.
 *   Student -> sees the list only (read-only)
 *   Teacher -> also sees Add / Edit / Delete controls
 * The API enforces the same rules, so hiding buttons is for usability, not security.
 */
export function CoursesPage() {
    const { isTeacher } = useAuth();

    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [search, setSearch] = useState('');

    // Form state: null = closed; editing === null + formOpen = "new course"
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Course | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

    // ----- READ -----
    const loadCourses = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            setCourses(await courseService.getCourses());
        } catch (err) {
            setCourses([]);
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    // useEffect with [] runs once, after the first render: load the list
    useEffect(() => {
        void loadCourses();
    }, [loadCourses]);

    const visibleCourses = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return courses;
        return courses.filter(c => c.code.toLowerCase().includes(term) || c.title.toLowerCase().includes(term));
    }, [courses, search]);

    const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);

    // ----- form helpers -----
    const startCreate = () => {
        setEditing(null);
        setFormOpen(true);
        setSuccess('');
    };

    const startEdit = (course: Course) => {
        setEditing(course);
        setFormOpen(true);
        setSuccess('');
    };

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
    };

    // ----- CREATE / UPDATE -----
    const handleSave = async (form: CourseForm) => {
        if (!isTeacher) return;
        setSaving(true);
        setError('');
        try {
            if (editing) {
                await courseService.updateCourse(editing.id, form);
            } else {
                await courseService.createCourse(form);
            }
            const message = editing ? 'Course updated.' : 'Course added.';
            closeForm();
            await loadCourses();
            setSuccess(message);
        } catch (err) {
            setSuccess('');
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    // ----- DELETE (two clicks: Delete, then Confirm) -----
    const handleDelete = async (course: Course) => {
        if (!isTeacher) return;
        setError('');
        try {
            await courseService.deleteCourse(course.id);
            setConfirmDeleteId(null);
            await loadCourses();
            setSuccess(`Course ${course.code} deleted.`);
        } catch (err) {
            setSuccess('');
            setError(getErrorMessage(err));
        }
    };

    return (
        <div className="page">
            <div className="page-head">
                <div>
                    <h1>Courses</h1>
                    {courses.length > 0 && (
                        <p className="page-summary">
                            <strong>{courses.length}</strong> {courses.length === 1 ? 'course' : 'courses'},{' '}
                            <strong>{totalCredits}</strong> credits in total
                        </p>
                    )}
                </div>

                <div className="page-tools">
                    {courses.length > 0 && (
                        <div className="search">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" aria-hidden="true">
                                <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
                            </svg>
                            <label className="visually-hidden" htmlFor="courseSearch">Search courses</label>
                            <input className="input" id="courseSearch" type="search" placeholder="Search by code or title"
                                   value={search} onChange={e => setSearch(e.target.value)} />
                        </div>
                    )}

                    {/* TEACHER ONLY: add button */}
                    {isTeacher && (
                        <button className="btn btn-primary" id="addCourseBtn" type="button" onClick={startCreate}>
                            + Add course
                        </button>
                    )}
                </div>
            </div>

            {/* STUDENT ONLY: read-only notice */}
            {!isTeacher && (
                <div className="notice notice-info" id="readOnlyNotice">
                    You can view courses. Only teachers can add, edit or delete them.
                </div>
            )}

            {error && <div className="notice notice-error" id="courseError" role="alert">{error}</div>}
            {success && <div className="notice notice-success" id="courseSuccess" role="status">{success}</div>}

            {/* TEACHER ONLY: add / edit form. "key" makes React start a fresh form for each course. */}
            {isTeacher && formOpen && (
                <CourseFormPanel
                    key={editing?.id ?? 'new'}
                    initial={editing
                        ? { code: editing.code, title: editing.title, description: editing.description ?? '', credits: editing.credits }
                        : EMPTY_FORM}
                    isEdit={editing !== null}
                    saving={saving}
                    onSave={handleSave}
                    onCancel={closeForm}
                />
            )}

            <div className={`course-list ${isTeacher ? '' : 'read-only'}`}>
                {loading && <div className="loading">Loading courses…</div>}

                {!loading && courses.length > 0 && (
                    <>
                        <div className="course-list-head" aria-hidden="true">
                            <span>Code</span>
                            <span>Course</span>
                            <span>Credits</span>
                            {isTeacher && <span />}
                        </div>

                        {visibleCourses.map(course => (
                            <div className="course-row" key={course.id} data-code={course.code}>
                                <div><span className="code-tag">{course.code}</span></div>

                                <div>
                                    <div className="course-title">{course.title}</div>
                                    {course.description && <p className="course-desc">{course.description}</p>}
                                    {course.createdByName && <div className="course-meta">Taught by {course.createdByName}</div>}
                                </div>

                                <div className="credits">
                                    <div className="pips" aria-hidden="true">
                                        {CREDIT_SCALE.map(n => (
                                            <span key={n} className={`pip ${n <= course.credits ? 'on' : ''}`} />
                                        ))}
                                    </div>
                                    <span className="credits-label">
                                        <strong>{course.credits}</strong> {course.credits === 1 ? 'credit' : 'credits'}
                                    </span>
                                </div>

                                {/* TEACHER ONLY: edit / delete */}
                                {isTeacher && (
                                    <div className="row-actions">
                                        {confirmDeleteId === course.id ? (
                                            <>
                                                <span className="confirm-text">Delete {course.code}?</span>
                                                <button className="btn-link danger confirm-delete-btn" type="button"
                                                        onClick={() => void handleDelete(course)}>Yes, delete</button>
                                                <button className="btn-link cancel-delete-btn" type="button"
                                                        onClick={() => setConfirmDeleteId(null)}>Keep</button>
                                            </>
                                        ) : (
                                            <>
                                                <button className="btn-link edit-btn" type="button"
                                                        onClick={() => startEdit(course)}>Edit</button>
                                                <button className="btn-link danger delete-btn" type="button"
                                                        onClick={() => setConfirmDeleteId(course.id)}>Delete</button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}

                        {visibleCourses.length === 0 && (
                            <div className="empty">
                                <h2>No matches</h2>
                                <p>No course code or title contains "{search}".</p>
                                <button className="btn btn-secondary" type="button" onClick={() => setSearch('')}>
                                    Clear search
                                </button>
                            </div>
                        )}
                    </>
                )}

                {!loading && courses.length === 0 && !error && (
                    <div className="empty" id="noCourses">
                        <h2>No courses yet</h2>
                        <p>{isTeacher ? 'Add the first course and it will appear here for everyone.'
                                      : 'Check back once a teacher has added some.'}</p>
                        {isTeacher && (
                            <button className="btn btn-primary" type="button" onClick={startCreate}>+ Add course</button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
