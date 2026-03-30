import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { env } from './lib/env.js';
import { authRoutes } from './routes/auth.js';
import { repositoryRoutes } from './routes/repositories.js';
import { webhookRoutes } from './routes/webhooks.js';
import { eventRoutes } from './routes/events.js';

async function main() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: env.FRONTEND_URL,
    credentials: true,
  });

  await app.register(cookie);

  await app.register(webhookRoutes);
  await app.register(authRoutes);
  await app.register(repositoryRoutes);
  await app.register(eventRoutes);

  app.get('/api/health', async () => ({ status: 'ok' }));

  await app.listen({ port: env.PORT, host: '0.0.0.0' });
  console.log(`🚀 Server running on port ${env.PORT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
