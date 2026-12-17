import { test as base } from '@playwright/test';
import { INITIAL_NEWS as NEWS } from '@kodigo/schema';
import { NEWS_SEEN } from '../src/app/news';

// Study flows run as a returning visitor. news.spec.ts uses a fresh browser.
export const test = base.extend({
  page: async ({ page }, run) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value),
      [NEWS_SEEN, JSON.stringify(NEWS.map(item => item.id))]);
    await run(page);
  },
});
export { expect, type Page } from '@playwright/test';
