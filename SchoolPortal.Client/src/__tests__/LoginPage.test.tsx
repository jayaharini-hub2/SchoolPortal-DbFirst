import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/client';
import { getSession } from '../auth/tokenStorage';
import * as courseService from '../services/courseService';
import { httpError, loginAs, renderApp } from '../test/helpers';

jest.mock('../api/client', () => ({ api: { post: jest.fn() } }));
jest.mock('../services/courseService');

const mockedApi = api as jest.Mocked<typeof api>;
const mockedCourses = courseService as jest.Mocked<typeof courseService>;

describe('LoginPage + routing', () => {
    afterEach(() => jest.resetAllMocks());

    it('SUCCESS: logs in, stores the JWT in sessionStorage and opens the Courses page', async () => {
        mockedApi.post.mockResolvedValue({
            data: { token: 'jwt-1', expiresAt: new Date(Date.now() + 3600_000).toISOString(),
                    userId: 1, name: 'Tina Teacher', email: 'tina@test.com', role: 'Teacher' }
        });
        mockedCourses.getCourses.mockResolvedValue([]);
        const user = userEvent.setup();

        renderApp('/login');
        await user.type(screen.getByLabelText('Email'), 'tina@test.com');
        await user.type(screen.getByLabelText('Password'), 'secret1');
        await user.click(screen.getByRole('button', { name: 'Log in' }));

        expect(await screen.findByRole('heading', { name: 'Courses' })).toBeInTheDocument();
        expect(screen.getByText('Tina Teacher')).toBeInTheDocument();          // name in the top bar
        expect(getSession()?.token).toBe('jwt-1');
    });

    it('FAILURE: shows the error and stays on the login page', async () => {
        mockedApi.post.mockRejectedValue(httpError(401, { message: 'Invalid email or password.' }));
        const user = userEvent.setup();

        renderApp('/login');
        await user.type(screen.getByLabelText('Email'), 'tina@test.com');
        await user.type(screen.getByLabelText('Password'), 'wrong');
        await user.click(screen.getByRole('button', { name: 'Log in' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
        expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
        expect(getSession()).toBeNull();
    });

    it('shows ASP.NET Core model-validation errors (400 with an errors object)', async () => {
        mockedApi.post.mockRejectedValue(httpError(400, {
            title: 'One or more validation errors occurred.',
            errors: { Email: ['The Email field is not a valid e-mail address.'] }
        }));
        const user = userEvent.setup();

        renderApp('/login');
        await user.type(screen.getByLabelText('Email'), 'bad@');
        await user.type(screen.getByLabelText('Password'), 'x');
        await user.click(screen.getByRole('button', { name: 'Log in' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('The Email field is not a valid e-mail address.');
    });

    it('ROUTE GUARD: opening /courses while logged out shows the login page', () => {
        renderApp('/courses');

        expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
        expect(mockedCourses.getCourses).not.toHaveBeenCalled();
    });

    it('LOGOUT: clears sessionStorage and returns to the login page', async () => {
        loginAs('Student', 'Sam Student');
        mockedCourses.getCourses.mockResolvedValue([]);
        const user = userEvent.setup();

        renderApp('/courses');
        await user.click(await screen.findByRole('button', { name: 'Log out' }));

        expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
        expect(getSession()).toBeNull();
    });
});
