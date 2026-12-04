import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Etiquetas para que la app se instale bien en iPhone y la barra del sistema tome el color de la marca
const etiquetasInstalacion = (): Plugin => ({
  name: 'teconomy-etiquetas-instalacion',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { name: 'theme-color', content: '#2a78d6' }, injectTo: 'head' },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }, injectTo: 'head' },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Teconomy' }, injectTo: 'head' },
    { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
  ],
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    etiquetasInstalacion(),
    // App instalable (PWA): ícono propio, se abre en su ventana y carga rápido.
    // 'prompt': cuando subís una versión nueva, la app avisa y la persona elige cuándo actualizar.
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Teconomy',
        short_name: 'Teconomy',
        description: 'Tus finanzas personales, con calma.',
        lang: 'es-AR',
        start_url: '/inicio',
        scope: '/',
        display: 'standalone',
        background_color: '#efece5',
        theme_color: '#2a78d6',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Solo se guardan los archivos de la app; los datos siempre se piden a Supabase en el momento
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // la lectura de fotos (varios MB) se descarga solo cuando alguien la usa
        globIgnores: ['ocr/**'],
        navigateFallback: '/index.html',
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // la versión nueva toma el control de las pestañas abiertas apenas la persona toca «Actualizar»
        clientsClaim: true,
      },
    }),
  ],
})
