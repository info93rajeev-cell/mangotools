import { readFile } from 'node:fs/promises';
import { expect, type Locator, test } from '@playwright/test';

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

test('the second floor adds once and the saved totals match the preview', async ({ page }) => {
  test.setTimeout(60000);
  const b = (name: string | RegExp) =>
    page.getByRole('button', { name, exact: typeof name === 'string' });
  await page.goto('/construction-project-planner');
  await b(/इंजीनियर के रूप में खोलें/).click();
  await b('ड्रॉइंग जोड़ें').first().click();
  const dialog = page.getByRole('dialog');
  await dialog
    .locator('input[type=file]')
    .setInputFiles(
      ['01', '02', '03'].map((n) => `docs/construction-planner/test-house/S-${n}.pdf`),
    );
  await dialog
    .getByRole('button', { name: /Attach Sheet|शीट जोड़ें|जोड़ें/ })
    .last()
    .click();
  await expect(dialog).toBeHidden();
  await page.getByRole('tab', { name: 'ड्रॉइंग' }).or(b('ड्रॉइंग')).first().click();
  await b('English').click();
  for (const n of [1, 2, 3]) {
    await b(new RegExp(`S-0${n}`))
      .first()
      .click();
    const d = page
      .locator('details')
      .filter({ has: page.locator('summary').filter({ hasText: 'Read member schedule' }) })
      .last();
    await d.locator('summary').first().click();
    await b('Read this page').click();
    await b(/Select all complete/).click();
    await fillSheetNotes(d, n);
    await d.getByLabel(/I checked the selected/).check();
    await expect(b(/Save selected members/)).toBeEnabled();
    const expected = ['', '11.512', '23.823', '36.134'][n];
    await expect(d.locator('[role=status]')).toContainText(expected);
    if (n === 3) await expect(d.locator('[role=status]')).toContainText('2615.8 kg');
    await b(/Save selected members/).click();
    await expect(d.getByText('Saved in a new revision.')).toBeVisible();
    await expect(d).toContainText(expected);
  }
});

async function fillSheetNotes(d: Locator, n: number) {
  const pick = async (name: string, value: string) =>
    d.getByLabel(name).first().selectOption(value);
  await pick('Concrete grade', 'M20');
  await pick('Steel grade', 'Fe500');
  await pick('Method A · K', '3');
  await pick('Link hook angle', '135');
  if (n > 1) {
    await pick('Beam top ends', 'straight');
    await pick('S1 · Main bars along', 'width');
    await expect(d.getByText(/The sheet says main bars/)).toBeVisible();
    for (let i = 1; i <= 4; i++) await pick(`S${i} · Main bars along`, 'length');
  }
  for (const [kind, cover] of n === 1
    ? [
        ['Column', 40],
        ['Footing', 50],
      ]
    : [
        ['Beam', 25],
        ['Slab', 20],
      ]) {
    await d.getByLabel(`${kind} · Cover (mm)`).fill(String(cover));
    if (kind !== 'Footing')
      await d.getByLabel(`${kind} · Floors using this count`).fill(n === 1 ? '2' : '1');
  }
}
