import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { parseEnv } from './src/config/settings';
export default defineConfig(({ mode }) => {
  // Catch invalid deployment settings before shipping a broken bundle.
  parseEnv(loadEnv(mode, '.'));
  return { plugins: [react()], test: { environment: 'jsdom' } };
});
