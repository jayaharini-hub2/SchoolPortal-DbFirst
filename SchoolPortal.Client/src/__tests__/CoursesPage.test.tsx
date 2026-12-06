import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as courseService from '../services/courseService';
import { httpError, loginAs, networkError, renderApp } from '../test/helpers';
import type { Course } from '../types';

// JEST MOCK of the whole service module: the page calls these fakes instead of the API.
jest.mock('../services/courseService');
const mockedService = courseService as jest.Mocked<typeof courseService>;

const sampleCourses: Course[] = [
    { id: 1, code: 'CS101', title: 'Intro to Programming', credits: 3, createdByName: 'Tina' },
    { id: 2, code: 'CS102', title: 'Data Structures', credits: 4, createdByName: 'Tina' }
];

/** Waits until the course rows are on screen and returns them. */
const findRows = async () => {
    await screen.findByText('Intro to Programming');
    return document.querySelectorAll('.course-row');
};

describe('CoursesPage', () => {
    afterEach(() => jest.resetAllMocks());

    // ---------- API response handling ----------

    it('shows the courses when the API call SUCCEEDS', async () => {
        loginAs('Student');
        mockedService.getCourses.mockResolvedValue(sampleCourses);

        renderApp('/courses');

        expect(await findRows()).toHaveLength(2);
        expect(screen.getByText('CS102')).toBeInTheDocument();
        expect(screen.getByText(/credits in total/)).toHaveTextContent('2 courses, 7 credits in total');
    });

    it('shows the API error message when the call FAILS', async () => {
        loginAs('Student');
        mockedService.getCourses.mockRejectedValue(httpError(500, { message: 'Could not load courses.' }));

        renderApp('/courses');

        expect(await screen.findByRole('alert')).toHaveTextContent('Could not load courses.');
        expect(document.querySelectorAll('.course-row')).toHaveLength(0);
    });

    it('shows a friendly message when the server cannot be reached', async () => {
        loginAs('Student');
        mockedService.getCourses.mockRejectedValue(networkError());

        renderApp('/courses');

        expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
    });

    // ---------- Role-based UI visibility ----------

    it('TEACHER sees Add, Edit and Delete controls', async () => {
        loginAs('Teacher');
        mockedService.getCourses.mockResolvedValue(sampleCourses);

        renderApp('/courses');
        await findRows();

        expect(screen.getByRole('button', { name: '+ Add course' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(2);
        expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(2);
        expect(screen.queryByText(/Only teachers can add/)).not.toBeInTheDocument();
    });

    it('STUDENT does NOT see Add, Edit or Delete controls (read-only)', async () => {
        loginAs('Student');
        mockedService.getCourses.mockResolvedValue(sampleCourses);

        renderApp('/courses');
        expect(await findRows()).toHaveLength(2);     // the list itself is visible

        expect(screen.queryByRole('button', { name: '+ Add course' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        expect(screen.getByText(/Only teachers can add, edit or delete them/)).toBeInTheDocument();
        expect(screen.getByText('Student', { selector: '#navRole' })).toBeInTheDocument();
    });

    // ---------- Teacher CRUD flows (user interactions) ----------

    it('TEACHER adds a course: form -> POST -> list reloads -> success message', async () => {
        loginAs('Teacher');
        mockedService.getCourses
            .mockResolvedValueOnce(sampleCourses)
            .mockResolvedValueOnce([...sampleCourses, { id: 3, code: 'CS103', title: 'Algorithms', credits: 4 }]);
        mockedService.createCourse.mockResolvedValue({ id: 3, code: 'CS103', title: 'Algorithms', credits: 4 });
        const user = userEvent.setup();

        renderApp('/courses');
        await findRows();

        await user.click(screen.getByRole('button', { name: '+ Add course' }));
        await user.type(screen.getByLabelText('Code'), 'CS103');
        await user.type(screen.getByLabelText('Title'), 'Algorithms');
        await user.clear(screen.getByLabelText(/Credits/));
        await user.type(screen.getByLabelText(/Credits/), '4');
        await user.click(screen.getByRole('button', { name: 'Add course' }));

        expect(mockedService.createCourse).toHaveBeenCalledWith({ code: 'CS103', title: 'Algorithms', description: '', credits: 4 });
        expect(await screen.findByText('Course added.')).toBeInTheDocument();
        expect(screen.getByText('Algorithms')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Add course' })).not.toBeInTheDocument();   // form closed
    });

    it('TEACHER sees the API validation error when saving FAILS (409) and the form stays open', async () => {
        loginAs('Teacher');
        mockedService.getCourses.mockResolvedValue(sampleCourses);
        mockedService.createCourse.mockRejectedValue(httpError(409, { message: 'A course with code CS101 already exists.' }));
        const user = userEvent.setup();

        renderApp('/courses');
        await findRows();
        await user.click(screen.getByRole('button', { name: '+ Add course' }));
        await user.type(screen.getByLabelText('Code'), 'CS101');
        await user.type(screen.getByLabelText('Title'), 'Duplicate');
        await user.click(screen.getByRole('button', { name: 'Add course' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('A course with code CS101 already exists.');
        expect(screen.getByRole('button', { name: 'Add course' })).toBeInTheDocument();
    });

    it('TEACHER deletes a course after confirming', async () => {
        loginAs('Teacher');
        mockedService.getCourses
            .mockResolvedValueOnce(sampleCourses)
            .mockResolvedValueOnce([sampleCourses[1]]);
        mockedService.deleteCourse.mockResolvedValue();
        const user = userEvent.setup();

        renderApp('/courses');
        const rows = await findRows();

        await user.click(within(rows[0] as HTMLElement).getByRole('button', { name: 'Delete' }));
        expect(mockedService.deleteCourse).not.toHaveBeenCalled();          // first click only asks
        await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

        expect(mockedService.deleteCourse).toHaveBeenCalledWith(1);
        await waitFor(() => expect(document.querySelectorAll('.course-row')).toHaveLength(1));
        expect(screen.getByText('Course CS101 deleted.')).toBeInTheDocument();
    });

    // ---------- Search (state behavior) ----------

    it('filters the list as the user types in the search box', async () => {
        loginAs('Student');
        mockedService.getCourses.mockResolvedValue(sampleCourses);
        const user = userEvent.setup();

        renderApp('/courses');
        await findRows();
        await user.type(screen.getByLabelText('Search courses'), 'data');

        const rows = document.querySelectorAll('.course-row');
        expect(rows).toHaveLength(1);
        expect(rows[0]).toHaveTextContent('CS102');
    });
});
