import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'logo-app-light.svg',
        'logo-app-dark.svg',
        'pwa-icon.svg',
        'pwa-192.png',
        'pwa-192-dark.png',
        'pwa-512.png',
        'pwa-512-dark.png',
      ],
      manifest: {
        name: 'Guitar Cheatsheets',
        short_name: 'Guitar CS',
        description:
          'Guitar theory cheatsheets, scales, chord shapes, and ear training. Install for offline use after audio samples have loaded once.',
        theme_color: '#863bff',
        background_color: '#1a1028',
        display: 'standalone',
        start_url: './',
        icons: [
          {
            src: 'pwa-icon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'pwa-icon.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        runtimeCaching: [
          {
            urlPattern:
              /^https:\/\/cdn\.jsdelivr\.net\/gh\/gleitz\/midi-js-soundfonts@gh-pages\/FluidR3_GM\/electric_guitar_(clean|jazz)-mp3\/.*\.mp3$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gleitz-electric-guitar-mp3',
              expiration: {
                maxEntries: 160,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
