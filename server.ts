import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureDatabaseSeeded } from './src/db/seed.ts';
import { optionalAuth } from './src/middleware/auth.ts';
import { adminRouter } from './src/server/routes/admin.ts';
import { aiChefRouter } from './src/server/routes/aiChef.ts';
import { arModelsRouter } from './src/server/routes/arModels.ts';
import { authRouter } from './src/server/routes/auth.ts';
import { commerceRouter } from './src/server/routes/commerce.ts';
import { publicRouter } from './src/server/routes/public.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Security headers (iframe-compatible in AI Studio without blocking embedding)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  next();
});

app.use('/api/admin/upload', express.json({ limit: '36mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(
  '/uploads',
  express.static(path.resolve(__dirname, 'public/uploads'), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.glb')) res.setHeader('Content-Type', 'model/gltf-binary');
      if (filePath.endsWith('.gltf')) res.setHeader('Content-Type', 'model/gltf+json');
    },
  }),
);

// Lazy database seeding on first API request (never at module load)
app.use('/api', async (_req, res, next) => {
  try {
    await ensureDatabaseSeeded();
    next();
  } catch (error) {
    console.error('Database bootstrap failed:', error);
    res.status(503).json({ error: 'Database service temporarily unavailable' });
  }
});

app.use('/api', optionalAuth);
app.use('/api', publicRouter);
app.use('/api', authRouter);
app.use('/api', commerceRouter);
app.use('/api', aiChefRouter);
app.use('/api', arModelsRouter);
app.use('/api/admin', adminRouter);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BiteCraft server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
