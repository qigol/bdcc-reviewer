import { expect, test } from '@playwright/test';
import { INITIAL_NEWS as NEWS } from '@kodigo/schema';
import { NEWS_SEEN } from '../src/app/news';

const newItems = NEWS.filter(item => !item.archiveOnly);

test('unread news shares one scrollable dialog and stays dismissed after reload', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 460 });
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCount(1);
  await expect(dialog.getByRole('article')).toHaveCount(newItems.length);
  const list = dialog.getByRole('region', { name: 'Updates' });
  expect(await list.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  await dialog.getByRole('button', { name: 'Close news' }).click();
  await page.reload();
  await expect(page.getByTestId('term-menu')).toHaveCount(2);
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'News & updates' }).click();
  await expect(dialog.getByRole('article')).toHaveCount(NEWS.length);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('only a newly published message opens for a returning reader', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.evaluate(([key, value]) => localStorage.setItem(key, value),
    [NEWS_SEEN, JSON.stringify(newItems.slice(1).map(item => item.id))]);
  await page.reload();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('dialog')).toContainText(newItems[0].title);
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByTestId('term-menu')).toHaveCount(2);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
