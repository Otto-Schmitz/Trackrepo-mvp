import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { EventType } from '@prisma/client';

export async function eventRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/events', async (request) => {
    const {
      repositoryId,
      type,
      startDate,
      endDate,
      page = '1',
      limit = '50',
    } = request.query as {
      repositoryId?: string;
      type?: EventType;
      startDate?: string;
      endDate?: string;
      page?: string;
      limit?: string;
    };

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));

    const userRepos = await prisma.repository.findMany({
      where: { userId: request.userId! },
      select: { id: true },
    });
    const repoIds = userRepos.map((r) => r.id);

    if (repoIds.length === 0) {
      return { events: [], total: 0, page: pageNum, limit: limitNum };
    }

    const where: Record<string, unknown> = {
      repositoryId: repositoryId
        ? { in: repoIds.filter((id) => id === repositoryId) }
        : { in: repoIds },
    };

    if (type) {
      where.type = type;
    }

    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {};
      if (startDate) dateFilter.gte = new Date(startDate);
      if (endDate) dateFilter.lte = new Date(endDate);
      where.createdAt = dateFilter;
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          repository: {
            select: { fullName: true, owner: true, name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.event.count({ where }),
    ]);

    return {
      events,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    };
  });
}
