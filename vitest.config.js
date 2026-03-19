import { defineConfig } from 'vitest/config';
export default defineConfig({
    test: {
        reporters: ['verbose', 'junit'],
        outputFile: {
            junit: 'tests/reports/junit.xml',
        },
    },
});
