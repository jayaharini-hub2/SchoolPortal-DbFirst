// Shared TypeScript types (they match the JSON the API sends - ASP.NET Core uses camelCase).

export type Role = 'Student' | 'Teacher';

export interface Course {
    id: number;
    code: string;
    title: string;
    description?: string | null;
    credits: number;
    createdByUserId?: number;
    createdByName?: string | null;
    createdAt?: string;
    updatedAt?: string | null;
}

/** What the add/edit form sends to POST/PUT /api/courses. */
export interface CourseForm {
    code: string;
    title: string;
    description: string;
    credits: number;
}

/** Returned by POST /api/auth/login and kept in sessionStorage. */
export interface AuthSession {
    token: string;
    expiresAt: string;
    userId: number;
    name: string;
    email: string;
    role: Role;
}

/** Body for POST /api/auth/register. */
export interface RegisterPayload {
    name: string;
    dateOfBirth: string;   // yyyy-MM-dd
    designation: Role;
    email: string;
    password: string;
}

/** Error bodies the API can return. */
export interface ApiErrorBody {
    message?: string;                              // from ExceptionHandlingMiddleware
    title?: string;                                // from [ApiController] validation
    errors?: Record<string, string[]>;             // from [ApiController] validation
}
