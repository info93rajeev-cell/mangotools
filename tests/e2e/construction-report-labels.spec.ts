import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

async function openMenuAction(page: Page, name: string) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name, exact: true }).click();
}

test('construction schedules and reports show readable labels', async ({ page }, info) => {
  const camelCaseKey = /\b[a-z]+[A-Z][a-zA-Z]*:/;
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await openMenuAction(page, 'Sample Project');
  const bbs = page.getByRole('tab', { name: 'BBS & Quantities', exact: true });
  await bbs.click();
  const desktop = page.getByRole('table', { name: 'BBS & Quantities', exact: true });
  await expect(desktop).toContainText('Span (mm)');
  expect(await desktop.innerText()).not.toMatch(camelCaseKey);

  const print = page.locator('section[data-construction-report]');
  await expect(print).toContainText('Span (mm)');
  await page.emulateMedia({ media: 'print' });
  const printText = await print.innerText();
  expect(printText).not.toMatch(camelCaseKey);
  expect(printText).not.toContain('Cutting method: Method:');
  await page.emulateMedia({ media: 'screen' });

  await page.setViewportSize({ width: 375, height: 812 });
  const card = page.getByRole('region', { name: 'BBS & Quantities' }).locator('article').first();
  await expect(card).toBeVisible();
  await expect(card).toContainText('Span (mm)');
  expect(await card.innerText()).not.toMatch(camelCaseKey);
  await expect(card).not.toContainText('Bar mark');
  await info.attach('bbs-card-375px', { body: await card.screenshot(), contentType: 'image/png' });
});

test('revision comparison uses the member form label and a single unit', async ({ page }) => {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await openMenuAction(page, 'Sample Project');
  await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
  await page
    .getByRole('button', { name: 'Actions for F1 - Footing Set (F1-F6)', exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit F1 - Footing Set (F1-F6)', exact: true }).click();
  await page.getByLabel('Identical member count', { exact: true }).fill('13');
  await page.getByRole('checkbox', { name: /I checked all member inputs/ }).check();
  await page.getByRole('button', { name: 'Calculate and save new revision' }).click();
  await expect(page.getByText('Calculation saved as a new revision.')).toBeVisible();
  await page.getByRole('tab', { name: 'Revisions & Reports', exact: true }).click();
  const report = page.getByRole('region', { name: 'Revisions & Reports', exact: true });
  await expect(report.getByRole('cell', { name: 'Identical member count' })).toBeVisible();
  expect(await report.innerText()).not.toMatch(/\b[a-z]+[A-Z][a-zA-Z]*:/);
  const weight = report.getByRole('row').filter({ hasText: 'Weight (kg)' });
  await expect(weight.getByRole('cell').nth(1)).toHaveText(/^\d+\.\d{3}$/);
});

test('saved calculation versions agree across print, revisions and CSV', async ({ page }) => {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await openMenuAction(page, 'New project');
  const print = page.locator('section[data-construction-report]');
  await expect(print).toContainText('No calculation in this revision');
  const revisions = page.getByRole('tab', { name: 'Revisions & Reports', exact: true });
  const history = page.getByRole('region', { name: 'Revisions & Reports', exact: true });
  await revisions.click();
  await expect(history.getByText('No calculation in this revision', { exact: true })).toBeVisible();

  await openMenuAction(page, 'Sample Project');
  await expect(print).toContainText(/Engine version: \d+\.\d+\.\d+/);
  await expect(print).toContainText('Reference data version: planner-v2-is2502-1963-r3');
  const engine = (await print.getByText(/^Engine version:/).textContent())?.split(': ')[1];
  const reference = (await print.getByText(/^Reference data version:/).textContent())?.split(
    ': ',
  )[1];
  await page.reload();
  await revisions.click();
  await expect(history.getByRole('cell', { name: 'Calculated', exact: true })).toBeVisible();
  await expect(history.getByRole('cell', { name: reference, exact: true })).toHaveCount(0);
  await expect(print).toContainText(`Engine version: ${engine}`);
  await expect(print).toContainText(`Reference data version: ${reference}`);

  await page.getByRole('tab', { name: 'BBS & Quantities', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download BBS CSV', exact: true }).click();
  const path = await (await downloaded).path();
  if (!path) throw new Error('BBS did not download');
  const [header, ...rows] = (await readFile(path, 'utf8')).split('\r\n');
  expect(header).toMatch(/,"Shape dimensions \(mm\)","Engine version","Reference data version"$/);
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) expect(row.endsWith(`,"${engine}","${reference}"`)).toBe(true);
});

test('slab direction, drawing question and duplicate warning survive the editor flow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await openMenuAction(page, 'Sample Project');
  await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
  const confirm = page.getByRole('checkbox', { name: /I checked all member inputs/ });
  const save = page.getByRole('button', { name: 'Calculate and save new revision' });
  await page
    .getByRole('button', { name: 'Actions for F1 - Footing Set (F1-F6)', exact: true })
    .click();
  await page.getByRole('button', { name: /^Copy member F1/ }).click();
  const label = page.locator('#member-label');
  await expect(label).toBeFocused();
  await label.fill('F1 - Footing Set (F1-F6)');
  await confirm.check();
  let message = '';
  page.once('dialog', async (dialog) => {
    message = dialog.message();
    await dialog.dismiss();
  });
  await save.click();
  expect(message).toContain('counts both quantities');
  await page.getByRole('button', { name: /^Actions for S2 - Slab Zone/ }).click();
  await page.getByRole('button', { name: /^Edit S2 - Slab Zone/ }).click();
  const axis = page.getByLabel('Main bars run along');
  await expect(axis).toHaveValue('width');
  await axis.selectOption('length');
  const note = 'S-04 says 120 mm, schedule says 125 mm.';
  await page.getByLabel('Ask the engineer (saved note)').fill(note);
  await confirm.check();
  await save.click();
  await expect(page.getByText('Calculation saved as a new revision.')).toBeVisible();
  await page.reload();
  await page.getByRole('tab', { name: 'BBS & Quantities', exact: true }).click();
  const table = page.getByRole('table', { name: 'BBS & Quantities', exact: true });
  await expect(table).toContainText('Lap/anchorage not included');
  expect(
    await table.evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth + 1 &&
        el.getBoundingClientRect().right <= window.innerWidth,
    ),
  ).toBe(true);
  const print = page.locator('section[data-construction-report]');
  await expect(print).toContainText(note);
  await expect(print).toContainText('Main bars run along Length');
  await expect(print).toContainText('Hook angle 135°');
});
