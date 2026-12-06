import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite builds the React app into the Web API's wwwroot folder,
// so IIS Express serves the frontend and the API from the same address (no CORS needed).
export default defineConfig({
    plugins: [react()],
    build: {
        outDir: '../SchoolPortal.Api/wwwroot',
        emptyOutDir: true
    },
    server: {
        // "npm run dev" (optional hot-reload while coding): forward /api calls to the running API
        proxy: {
            '/api': { target: 'https://localhost:44395', changeOrigin: true, secure: false }
        }
    }
});
