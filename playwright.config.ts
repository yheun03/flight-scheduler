import { defineConfig } from '@playwright/test';
export default defineConfig({
    testDir: './tests/e2e',
    use: { baseURL: 'http://127.0.0.1:3100', trace: 'retain-on-failure' },
    webServer: {
        command: process.env.E2E_PREVIEW ? 'npm run preview -- --port 3100' : 'npm run dev -- --port 3100',
        url: 'http://127.0.0.1:3100',
        reuseExistingServer: !process.env.CI,
    },
});
