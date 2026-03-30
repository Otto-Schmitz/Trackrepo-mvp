import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import { env } from '../lib/env.js';
import { prisma } from '../lib/prisma.js';

export async function authRoutes(app: FastifyInstance) {
  app.get('/api/auth/github', async (_request, reply) => {
    const params = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      redirect_uri: `${env.BACKEND_URL}/api/auth/github/callback`,
      scope: 'read:user user:email repo admin:repo_hook',
    });
    return reply.redirect(`https://github.com/login/oauth/authorize?${params}`);
  });

  app.get('/api/auth/github/callback', async (request, reply) => {
    const { code } = request.query as { code: string };

    if (!code) {
      return reply.redirect(`${env.FRONTEND_URL}/login?error=no_code`);
    }

    try {
      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });

      const tokenData = (await tokenResponse.json()) as {
        access_token: string;
        error?: string;
      };

      if (tokenData.error || !tokenData.access_token) {
        return reply.redirect(`${env.FRONTEND_URL}/login?error=token_failed`);
      }

      const userResponse = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/vnd.github+json',
        },
      });

      const githubUser = (await userResponse.json()) as {
        id: number;
        login: string;
        name: string | null;
        avatar_url: string;
      };

      const user = await prisma.user.upsert({
        where: { githubId: githubUser.id },
        update: {
          username: githubUser.login,
          displayName: githubUser.name,
          avatarUrl: githubUser.avatar_url,
          accessToken: tokenData.access_token,
        },
        create: {
          githubId: githubUser.id,
          username: githubUser.login,
          displayName: githubUser.name,
          avatarUrl: githubUser.avatar_url,
          accessToken: tokenData.access_token,
        },
      });

      const jwtToken = jwt.sign({ userId: user.id }, env.JWT_SECRET, {
        expiresIn: '7d',
      });

      return reply.redirect(`${env.FRONTEND_URL}/auth/callback?token=${jwtToken}`);
    } catch (error) {
      console.error('OAuth error:', error);
      return reply.redirect(`${env.FRONTEND_URL}/login?error=server_error`);
    }
  });

  app.get('/api/auth/me', {
    preHandler: [async (request, reply) => {
      const { authMiddleware } = await import('../middleware/auth.js');
      return authMiddleware(request, reply);
    }],
  }, async (request) => {
    const user = await prisma.user.findUnique({
      where: { id: request.userId },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        createdAt: true,
      },
    });
    return user;
  });
}
