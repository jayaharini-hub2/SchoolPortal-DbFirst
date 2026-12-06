import axios from 'axios';
import type { ApiErrorBody } from '../types';

/**
 * Turns any error from an Axios call into a message we can show the user.
 * Handles:
 *   { message: "..." }                 -> from ExceptionHandlingMiddleware
 *   { title: "...", errors: {...} }    -> from [ApiController] model validation
 *   no response at all                 -> server not reachable
 */
export function getErrorMessage(error: unknown): string {
    if (!axios.isAxiosError(error)) {
        return 'Something went wrong.';
    }
    if (!error.response) {
        return 'Cannot reach the server. Is the API running?';
    }
    if (error.response.status === 403) {
        return 'You do not have permission to do that.';
    }

    const data = error.response.data as ApiErrorBody | undefined;
    if (data?.message) {
        return data.message;
    }
    if (data?.errors) {
        const firstKey = Object.keys(data.errors)[0];
        if (firstKey && data.errors[firstKey].length) {
            return data.errors[firstKey][0];
        }
    }
    if (data?.title) {
        return data.title;
    }
    return `Something went wrong (HTTP ${error.response.status}).`;
}
