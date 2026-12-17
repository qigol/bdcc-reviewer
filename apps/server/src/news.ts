import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { INITIAL_NEWS, NewsFields, NewsRecord, type NewsItem } from '@kodigo/schema';
import { bodyError } from './validation';

export function registerNews(app: FastifyInstance, dataDir: string, requireAdmin: (req: FastifyRequest, reply: FastifyReply) => boolean) {
  const file = path.join(dataDir, 'news.json');
  async function read() {
    try {
      return NewsRecord.array().parse(JSON.parse(await fs.readFile(file, 'utf8')));
    } catch (e: any) {
      if (e.code === 'ENOENT') return INITIAL_NEWS;
      throw e;
    }
  }

  // Serialize read-modify-write operations. Readers always see a complete snapshot.
  let pending = Promise.resolve();
  function update(change: (items: NewsItem[]) => NewsItem[]) {
    const result = pending.then(async () => {
      const items = change(await read());
      await fs.mkdir(dataDir, { recursive: true });
      const tmp = file + '.' + randomUUID();
      try {
        await fs.writeFile(tmp, JSON.stringify(items, null, 2));
        await fs.rename(tmp, file);
      } finally {
        await fs.rm(tmp, { force: true });
      }
      return items;
    });
    pending = result.then(() => {}, () => {});
    return result;
  }

  app.get('/api/news', async (_req, reply) => {
    reply.header('cache-control', 'no-store');
    return read();
  });

  app.post('/api/news', async (req, reply) => {
    if (!requireAdmin(req, reply)) return;
    const body = NewsFields.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: bodyError(body.error) });
    return update(items => [{ ...body.data, id: randomUUID() }, ...items]);
  });

  app.route<{ Params: { id: string } }>({
    method: ['PUT', 'DELETE'], url: '/api/news/:id',
    async handler(req, reply) {
      if (!requireAdmin(req, reply)) return;
      const { id } = req.params;
      const body = req.method === 'PUT' ? NewsFields.safeParse(req.body) : null;
      if (body && !body.success) return reply.code(400).send({ error: bodyError(body.error) });
      return update(items => {
        if (!items.some(item => item.id === id)) throw Object.assign(new Error('Update no longer exists'), { statusCode: 404 });
        return body ? items.map(item => item.id === id ? { ...body.data, id } : item) : items.filter(item => item.id !== id);
      });
    },
  });
}
