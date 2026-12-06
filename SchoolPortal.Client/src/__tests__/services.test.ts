import { api } from '../api/client';
import { getSession } from '../auth/tokenStorage';
import * as authService from '../services/authService';
import * as courseService from '../services/courseService';
import { httpError } from '../test/helpers';

// JEST MOCK: replace the real Axios instance so no HTTP request is ever sent.
jest.mock('../api/client', () => ({
    api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() }
}));

const mockedApi = api as jest.Mocked<typeof api>;

describe('authService', () => {
    afterEach(() => jest.clearAllMocks());

    it('login SUCCESS: posts the credentials and stores the JWT in sessionStorage', async () => {
        // Arrange
        mockedApi.post.mockResolvedValue({
            data: { token: 'jwt-123', expiresAt: new Date(Date.now() + 3600_000).toISOString(),
                    userId: 3, name: 'Tina', email: 'tina@test.com', role: 'Teacher' }
        });

        // Act
        const session = await authService.login('tina@test.com', 'secret1');

        // Assert
        expect(mockedApi.post).toHaveBeenCalledWith('/auth/login', { email: 'tina@test.com', password: 'secret1' });
        expect(session.role).toBe('Teacher');
        expect(getSession()?.token).toBe('jwt-123');
    });

    it('login FAILURE (401): rejects and stores nothing', async () => {
        mockedApi.post.mockRejectedValue(httpError(401, { message: 'Invalid email or password.' }));

        await expect(authService.login('tina@test.com', 'wrong')).rejects.toMatchObject({ response: { status: 401 } });

        expect(getSession()).toBeNull();
    });

    it('register posts the account and does not log the user in', async () => {
        mockedApi.post.mockResolvedValue({ data: { id: 9 } });
        const account = { name: 'Sam', dateOfBirth: '2004-05-01', designation: 'Student' as const, email: 's@test.com', password: 'secret1' };

        await authService.register(account);

        expect(mockedApi.post).toHaveBeenCalledWith('/auth/register', account);
        expect(getSession()).toBeNull();
    });
});

describe('courseService', () => {
    afterEach(() => jest.clearAllMocks());

    it('getCourses SUCCESS: returns the list from GET /courses', async () => {
        mockedApi.get.mockResolvedValue({ data: [{ id: 1, code: 'CS101', title: 'Intro', credits: 3 }] });

        const courses = await courseService.getCourses();

        expect(mockedApi.get).toHaveBeenCalledWith('/courses');
        expect(courses[0].code).toBe('CS101');
    });

    it('getCourses FAILURE (500): passes the error on', async () => {
        mockedApi.get.mockRejectedValue(httpError(500, { message: 'Could not load courses.' }));

        await expect(courseService.getCourses()).rejects.toMatchObject({ response: { status: 500 } });
    });

    it('createCourse / updateCourse / deleteCourse call POST / PUT / DELETE', async () => {
        const form = { code: 'CS102', title: 'Data Structures', description: '', credits: 4 };
        mockedApi.post.mockResolvedValue({ data: { id: 2, ...form } });
        mockedApi.put.mockResolvedValue({ data: { id: 2, ...form } });
        mockedApi.delete.mockResolvedValue({ data: undefined });

        const created = await courseService.createCourse(form);
        await courseService.updateCourse(2, form);
        await courseService.deleteCourse(2);

        expect(created.id).toBe(2);
        expect(mockedApi.post).toHaveBeenCalledWith('/courses', form);
        expect(mockedApi.put).toHaveBeenCalledWith('/courses/2', form);
        expect(mockedApi.delete).toHaveBeenCalledWith('/courses/2');
    });
});
