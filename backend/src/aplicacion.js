import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { configuracion } from './configuracion.js';
import { manejarErrores, noEncontrado } from './intermedios/errores.js';
import { sesion } from './intermedios/sesion.js';
import { api } from './rutas/api.js';

const WEB = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));

export function crearAplicacion() {
  const app = express();
  app.set('trust proxy', 1); // Railway atiende HTTPS y reenvía la dirección real
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"], // las barras y gráficos usan style="width:..."
          imgSrc: ["'self'", 'data:', 'blob:'],
          upgradeInsecureRequests: configuracion.produccion ? [] : null,
        },
      },
      strictTransportSecurity: configuracion.produccion,
    }),
  );
  app.use(compression());

  // /api/v1 es la misma API con versión: una app instalada en celulares no se actualiza a la vez que el servidor
  const API = ['/api/v1', '/api'];
  app.use(API, cookieParser(), (req, res, siguiente) => {
    res.set('Cache-Control', 'no-store');
    siguiente();
  });
  app.use(API, sesion, api, noEncontrado);

  // En producción el mismo servidor entrega la web compilada (npm run build)
  if (existsSync(WEB)) {
    app.use('/assets', express.static(WEB + 'assets', { immutable: true, maxAge: '1y', fallthrough: false }));
    // WhatsApp y las redes piden la dirección completa de la imagen. Railway informa el dominio en esta variable
    const dominio = process.env.RAILWAY_PUBLIC_DOMAIN;
    app.get(['/', '/index.html'], async (req, res) => {
      const pagina = await readFile(WEB + 'index.html', 'utf8'); // se lee cada vez: cambia al volver a compilar
      res.set('Cache-Control', 'no-cache').type('html');
      res.send(pagina.replace('content="/img/', `content="${dominio ? `https://${dominio}` : ''}/img/`));
    });
    app.use(express.static(WEB, { maxAge: '1h', setHeaders: (res, ruta) => ruta.endsWith('.html') && res.set('Cache-Control', 'no-cache') }));
  }
  app.use((req, res) => res.status(404).type('text').send('No encontramos esa página.'));
  app.use(manejarErrores);
  return app;
}
