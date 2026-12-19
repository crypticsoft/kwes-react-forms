// src/setupTests.js
import { afterEach, afterAll, beforeAll } from 'vitest';
import { server } from './mocks/server';
import { cleanup } from '@testing-library/react';


// Establish API mocking before all tests.

beforeAll(() => server.listen());

// Reset any request handlers that we may add during the tests,

// so they don't affect other tests.

afterEach(() => {
    server.resetHandlers();

    // runs a cleanup after each test case (e.g. clearing jsdom)
    cleanup();
});

// Clean up after the tests are finished.

afterAll(() => server.close());
