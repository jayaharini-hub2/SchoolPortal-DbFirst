import { api } from '../api/client';
import type { Course, CourseForm } from '../types';

/** Calls the /api/courses endpoints. The Axios interceptor adds the JWT automatically. */
export async function getCourses(): Promise<Course[]> {
    const response = await api.get<Course[]>('/courses');
    return response.data;
}

export async function createCourse(course: CourseForm): Promise<Course> {
    const response = await api.post<Course>('/courses', course);
    return response.data;
}

export async function updateCourse(id: number, course: CourseForm): Promise<Course> {
    const response = await api.put<Course>(`/courses/${id}`, course);
    return response.data;
}

export async function deleteCourse(id: number): Promise<void> {
    await api.delete(`/courses/${id}`);
}
