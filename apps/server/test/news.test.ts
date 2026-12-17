import { describe, expect, it } from 'vitest';
import { INITIAL_NEWS } from '@kodigo/schema';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { ADMIN, makeFixture } from './fixtures';

const payload = { date: '2026-12-17', title: 'Spring update', blurb: 'Welcome!', to: '/plan', featured: true };

describe('news feed', () => {
  it('requires admin access for every write and rejects invalid posts', async () => {
    const fx = await makeFixture();
    try {
      const url = '/api/news';
      for (const method of ['POST', 'PUT', 'DELETE'] as const) {
        const response = await fx.app.inject({ method, url: method === 'POST' ? url : url + '/y3-spring', payload });
        expect(response.statusCode).toBe(401);
      }
      for (const invalid of [{ title: '  ' }, { date: '2026-02-31' }, { to: '//other.test' }, { to: '/\\other.test' }, { to: 'javascript:void(0)' }]) {
        const response = await fx.app.inject({ method: 'POST', url, headers: ADMIN, payload: { ...payload, ...invalid } });
        expect(response.statusCode).toBe(400);
      }
      expect((await fx.app.inject(url)).json()).toEqual(INITIAL_NEWS);
    } finally { await fx.close(); }
  });

  it('serializes concurrent posts, preserves IDs on edit and keeps deletions across restarts', async () => {
    const fx = await makeFixture();
    const url = '/api/news';
    try {
      const post = () => fx.app.inject({ method: 'POST', url, headers: ADMIN, payload });
      await Promise.all([post(), post()]);
      const feed = (await fx.app.inject(url)).json();
      expect(feed).toHaveLength(INITIAL_NEWS.length + 2);
      expect(feed[0].id).not.toBe(feed[1].id);
      const id = feed[0].id;
      const edit = await fx.app.inject({ method: 'PUT', url: url + '/' + id, headers: ADMIN, payload: { ...payload, id: 'changed', title: 'Updated' } });
      expect(edit.json()[0]).toMatchObject({ id, title: 'Updated' });
      for (const item of feed) {
        const res = await fx.app.inject({ method: 'DELETE', url: url + '/' + item.id, headers: ADMIN });
        expect(res.statusCode).toBe(200);
      }
      expect((await fx.app.inject({ method: 'DELETE', url: url + '/' + id, headers: ADMIN })).statusCode).toBe(404);
      const other = await buildApp(loadConfig({ DATA_DIR: fx.dataDir, MODULES_BUILTIN: fx.builtinDir, WEB_DIR: fx.webDir }), { logger: false });
      try { expect((await other.app.inject(url)).json()).toEqual([]); } finally { await other.close(); }
    } finally { await fx.close(); }
  });
});
