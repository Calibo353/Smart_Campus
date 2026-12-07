import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { getDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import apiRouter from './routes/api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const db = getDb();
  seedDatabase(db, false);

  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(cors({ origin: process.env.ALLOWED_ORIGIN || true }));
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', apiRouter);

  const publicDir = path.resolve(__dirname, '../public');
  app.use(express.static(publicDir));

  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    const indexPath = path.join(publicDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
    return next();
  });

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Internal Server Error' });
  });

  return app;
}

let cachedApp = null;
export function getOrCreateApp() {
  if (!cachedApp) {
    cachedApp = createApp();
  }
  return cachedApp;
}

export default function handler(req, res) {
  try {
    const app = getOrCreateApp();
    return app(req, res);
  } catch (err) {
    console.error('Smart Campus serverless error:', err);
    res.status(500).json({ error: err.message || 'Server initialization failed' });
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Smart Campus AI & ML Server running at http://localhost:${port}`);
  });
}
