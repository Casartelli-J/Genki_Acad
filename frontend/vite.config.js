import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode, command }) => {
    const env = loadEnv(mode, process.cwd(), '');
    if (command === 'build' && process.env.VERCEL === '1') {
        const apiUrl = process.env.VITE_API_URL || env.VITE_API_URL;
        let valid = false;
        try {
            const url = new URL(apiUrl);
            valid = url.protocol === 'https:' && url.pathname.replace(/\/+$/, '') === '/api/v1' && !url.search && !url.hash && !url.username && !url.password && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
        } catch { /* invalid or missing URL */ }
        if (!valid) throw new Error('Configure VITE_API_URL no projeto frontend do Vercel: https://SEU-BACKEND.vercel.app/api/v1');
    }
    return {
        plugins: [react()],
        server: {
            port: 5173,
            proxy: { '/api/v1': { target: env.GENKI_BACKEND || 'http://127.0.0.1:3000', changeOrigin: true } },
        },
    };
});
