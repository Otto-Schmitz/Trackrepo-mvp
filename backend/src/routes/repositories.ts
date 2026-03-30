import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { createOctokit } from '../lib/github.js';
import { env } from '../lib/env.js';

export async function repositoryRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/repos/github', async (request) => {
    const octokit = createOctokit(request.userToken!);
    const { data } = await octokit.rest.repos.listForAuthenticatedUser({
      sort: 'updated',
      per_page: 100,
      affiliation: 'owner,collaborator,organization_member',
    });

    const tracked = await prisma.repository.findMany({
      where: { userId: request.userId! },
      select: { githubId: true },
    });
    const trackedIds = new Set(tracked.map((r) => r.githubId));

    return data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      owner: repo.owner.login,
      description: repo.description,
      isPrivate: repo.private,
      isTracked: trackedIds.has(repo.id),
    }));
  });

  app.get('/api/repos', async (request) => {
    return prisma.repository.findMany({
      where: { userId: request.userId! },
      orderBy: { createdAt: 'desc' },
    });
  });

  app.post('/api/repos/track', async (request, reply) => {
    const { githubId, name, fullName, owner, description } = request.body as {
      githubId: number;
      name: string;
      fullName: string;
      owner: string;
      description?: string;
    };

    const existing = await prisma.repository.findUnique({
      where: {
        userId_githubId: {
          userId: request.userId!,
          githubId,
        },
      },
    });

    if (existing) {
      return reply.status(409).send({ error: 'Repositório já está sendo monitorado' });
    }

    let webhookId: number | null = null;
    try {
      const octokit = createOctokit(request.userToken!);
      const { data: webhook } = await octokit.rest.repos.createWebhook({
        owner,
        repo: name,
        config: {
          url: `${env.BACKEND_URL}/api/webhooks/github`,
          content_type: 'json',
          secret: env.WEBHOOK_SECRET,
        },
        events: ['push', 'pull_request', 'issues', 'issue_comment', 'pull_request_review_comment'],
        active: true,
      });
      webhookId = webhook.id;
    } catch (error) {
      console.error('Erro ao criar webhook:', error);
    }

    const repo = await prisma.repository.create({
      data: {
        githubId,
        name,
        fullName,
        owner,
        description,
        webhookId,
        webhookActive: webhookId !== null,
        userId: request.userId!,
      },
    });

    return reply.status(201).send(repo);
  });

  app.delete('/api/repos/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const repo = await prisma.repository.findFirst({
      where: { id, userId: request.userId! },
    });

    if (!repo) {
      return reply.status(404).send({ error: 'Repositório não encontrado' });
    }

    if (repo.webhookId) {
      try {
        const octokit = createOctokit(request.userToken!);
        await octokit.rest.repos.deleteWebhook({
          owner: repo.owner,
          repo: repo.name,
          hook_id: repo.webhookId,
        });
      } catch (error) {
        console.error('Erro ao remover webhook:', error);
      }
    }

    await prisma.repository.delete({ where: { id } });
    return reply.status(204).send();
  });
}
