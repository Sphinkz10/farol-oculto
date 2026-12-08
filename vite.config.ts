import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: process.env.VITE_BASE ?? '/', define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify((process.env.RAILWAY_GIT_COMMIT_SHA ?? 'local').slice(0, 7)) }, plugins: [react()], test: { include: ['tests/**/*.test.ts'] } } as any);
