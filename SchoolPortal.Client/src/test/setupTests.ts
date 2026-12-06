// Runs before every test file: adds matchers like toBeInTheDocument() and toHaveTextContent().
import '@testing-library/jest-dom';

// Each test starts logged out.
beforeEach(() => {
    sessionStorage.clear();
});
