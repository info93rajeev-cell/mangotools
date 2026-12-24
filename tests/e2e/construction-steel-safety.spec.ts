import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('an explicit row check alone changes the BBS screen, paper and CSV together', async ({
  page,
}) => {
  await page.goto('/construction-project-planner');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('English').click();
  await button('Menu').click();
  await button('Sample Project').click();
  await page.getByRole('tab', { name: 'BBS & Quantities', exact: true }).click();
  await button('Save stock length').click();
  await expect(page.getByText('Saved stock length · 12 m')).toBeVisible();
  const table = page.getByRole('table', { name: 'BBS & Quantities', exact: true });
  const row = table.locator('tbody').first();
  await expect(row).toContainText('Check first');
  await row.getByRole('button').first().click();
  await row.getByLabel('Checked by').fill('Site engineer');
  await row.getByLabel('Check date').fill('2026-01-01');
  await row.getByRole('checkbox').check();
  await row.getByRole('button', { name: 'Confirm this row' }).click();
  await expect(row).toContainText('Confirmed');
  const print = page
    .locator('[data-construction-report]')
    .filter({ hasText: 'Site engineer' })
    .first();
  await expect(print).toContainText('Site engineer');
  await expect(print.locator('td strong').filter({ hasText: '✕ DO NOT CUT' }).first()).toHaveCSS(
    'font-weight',
    '700',
  );
  const pending = page.waitForEvent('download');
  await button('Download BBS CSV').click();
  const path = await (await pending).path();
  if (!path) throw Error('missing CSV');
  const csv = await readFile(path, 'utf8');
  expect(csv).toContain('"Confirmed"');
  expect(csv).toContain('"Check first"');
  expect(csv).toContain('"No"');
  expect(csv).not.toContain('"yes"');
});
