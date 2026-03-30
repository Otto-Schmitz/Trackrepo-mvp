import { FastifyInstance } from 'fastify';
import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { env } from '../lib/env.js';
import { EventType } from '@prisma/client';

function verifySignature(payload: string, signature: string | undefined): boolean {
  if (!signature) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', env.WEBHOOK_SECRET).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

interface WebhookPayload {
  repository?: {
    id: number;
    full_name: string;
  };
  sender?: {
    login: string;
    avatar_url: string;
  };
  action?: string;
  ref?: string;
  commits?: Array<{
    id: string;
    message: string;
    url: string;
    author: { name: string; username?: string };
  }>;
  pull_request?: {
    id: number;
    number: number;
    title: string;
    body: string | null;
    html_url: string;
    user: { login: string; avatar_url: string };
  };
  issue?: {
    id: number;
    number: number;
    title: string;
    body: string | null;
    html_url: string;
    user: { login: string; avatar_url: string };
  };
  comment?: {
    id: number;
    body: string;
    html_url: string;
    user: { login: string; avatar_url: string };
  };
}

export async function webhookRoutes(app: FastifyInstance) {
  app.addContentTypeParser(
    'application/json',
    { parseAs: 'string' },
    (_req, body, done) => {
      done(null, body);
    }
  );

  app.post('/api/webhooks/github', async (request, reply) => {
    const rawBody = request.body as string;
    const signature = request.headers['x-hub-signature-256'] as string | undefined;

    if (!verifySignature(rawBody, signature)) {
      return reply.status(401).send({ error: 'Assinatura inválida' });
    }

    const event = request.headers['x-github-event'] as string;
    const payload: WebhookPayload = JSON.parse(rawBody);

    if (!payload.repository) {
      return reply.status(200).send({ status: 'ignored', reason: 'no repository' });
    }

    const repos = await prisma.repository.findMany({
      where: { githubId: payload.repository.id, webhookActive: true },
    });

    if (repos.length === 0) {
      return reply.status(200).send({ status: 'ignored', reason: 'repo not tracked' });
    }

    const eventsToCreate: Array<{
      type: EventType;
      action?: string;
      title: string;
      body?: string;
      url?: string;
      author: string;
      authorAvatar?: string;
      ref?: string;
      repositoryId: string;
      githubEventId?: string;
    }> = [];

    for (const repo of repos) {
      switch (event) {
        case 'push': {
          if (payload.commits) {
            for (const commit of payload.commits) {
              eventsToCreate.push({
                type: EventType.COMMIT,
                title: commit.message.split('\n')[0],
                body: commit.message,
                url: commit.url,
                author: commit.author.username || commit.author.name,
                authorAvatar: payload.sender?.avatar_url,
                ref: payload.ref,
                repositoryId: repo.id,
                githubEventId: commit.id,
              });
            }
          }
          break;
        }

        case 'pull_request': {
          if (payload.pull_request) {
            const pr = payload.pull_request;
            eventsToCreate.push({
              type: EventType.PULL_REQUEST,
              action: payload.action,
              title: `PR #${pr.number}: ${pr.title}`,
              body: pr.body || undefined,
              url: pr.html_url,
              author: pr.user.login,
              authorAvatar: pr.user.avatar_url,
              repositoryId: repo.id,
              githubEventId: String(pr.id),
            });
          }
          break;
        }

        case 'issues': {
          if (payload.issue) {
            const issue = payload.issue;
            eventsToCreate.push({
              type: EventType.ISSUE,
              action: payload.action,
              title: `Issue #${issue.number}: ${issue.title}`,
              body: issue.body || undefined,
              url: issue.html_url,
              author: issue.user.login,
              authorAvatar: issue.user.avatar_url,
              repositoryId: repo.id,
              githubEventId: String(issue.id),
            });
          }
          break;
        }

        case 'issue_comment':
        case 'pull_request_review_comment': {
          if (payload.comment) {
            const comment = payload.comment;
            const context = payload.issue
              ? `Issue #${payload.issue.number}`
              : payload.pull_request
                ? `PR #${payload.pull_request.number}`
                : '';
            eventsToCreate.push({
              type: EventType.COMMENT,
              action: payload.action,
              title: `Comentário em ${context}`,
              body: comment.body,
              url: comment.html_url,
              author: comment.user.login,
              authorAvatar: comment.user.avatar_url,
              repositoryId: repo.id,
              githubEventId: String(comment.id),
            });
          }
          break;
        }
      }
    }

    if (eventsToCreate.length > 0) {
      await prisma.event.createMany({ data: eventsToCreate });
    }

    return reply.status(200).send({
      status: 'ok',
      eventsCreated: eventsToCreate.length,
    });
  });
}
