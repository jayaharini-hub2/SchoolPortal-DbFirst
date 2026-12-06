/**
 * Jest = test runner + assertion library for the React code.
 *  - ts-jest compiles the .ts/.tsx files
 *  - jsdom gives tests a fake browser (document, window, sessionStorage)
 *  - React Testing Library (in the tests) renders components into that fake browser
 */
module.exports = {
    testEnvironment: 'jsdom',
    roots: ['<rootDir>/src'],
    transform: {
        '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.jest.json' }]
    },
    moduleNameMapper: {
        // CSS imports mean nothing in tests
        '\\.css$': '<rootDir>/src/test/styleMock.js',
        // use axios' CommonJS build in Node
        '^axios$': 'axios/dist/node/axios.cjs'
    },
    setupFilesAfterEnv: ['<rootDir>/src/test/setupTests.ts'],
    testMatch: ['**/*.test.ts', '**/*.test.tsx']
};
