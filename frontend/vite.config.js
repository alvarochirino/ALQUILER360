import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => ({
  build: {
    target: 'esnext',
    cssMinify: false, // conserva light-dark() tal cual: de ahí sale el tema claro y oscuro
  },
  server: {
    port: 5173,
    // En desarrollo la API corre aparte, en el puerto del archivo .env de la carpeta principal
    proxy: { '/api': `http://localhost:${loadEnv(mode, '..', 'PORT').PORT || 3000}` },
  },
}));
