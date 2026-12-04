import { expect, test } from '@playwright/test';

test('construction schedules and reports show readable labels', async ({ page }, info) => {
  const camelCaseKey = /\b[a-z]+[A-Z][a-zA-Z]*:/;
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'Sample Project', exact: true }).click();
  const bbs = page.getByRole('tab', { name: 'BBS & Quantities', exact: true });
  await bbs.click();
  const desktop = page.getByRole('table', { name: 'BBS & Quantities', exact: true });
  await expect(desktop).toContainText('Span (mm)');
  await expect(desktop).not.toContainText(camelCaseKey);

  const print = page.locator('section[data-construction-report]');
  await expect(print).toContainText('Span (mm)');
  await expect(print).not.toContainText(camelCaseKey);
  await expect(print).not.toContainText('Cutting method: Method:');

  await page.setViewportSize({ width: 375, height: 812 });
  const card = page.getByRole('region', { name: 'BBS & Quantities' }).locator('article').first();
  await expect(card).toBeVisible();
  await expect(card).toContainText('Span (mm)');
  await expect(card).not.toContainText(camelCaseKey);
  await expect(card).not.toContainText('Bar mark');
  await info.attach('bbs-card-375px', { body: await card.screenshot(), contentType: 'image/png' });
});

test('revision comparison uses the member form label and a single unit', async ({ page }) => {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'Sample Project', exact: true }).click();
  await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
  await page.getByRole('button', { name: 'Edit F1 - Footing Set (F1-F6)', exact: true }).click();
  await page.getByLabel('Identical member count', { exact: true }).fill('13');
  await page.getByRole('checkbox', { name: /I checked all member inputs/ }).check();
  await page.getByRole('button', { name: 'Calculate and save new revision' }).click();
  await expect(page.getByText('Calculation saved as a new revision.')).toBeVisible();
  await page.getByRole('tab', { name: 'Revisions & Reports', exact: true }).click();
  const report = page.getByRole('region', { name: 'Revisions & Reports', exact: true });
  await expect(report.getByRole('cell', { name: 'Identical member count' })).toBeVisible();
  await expect(report).not.toContainText(/\b[a-z]+[A-Z][a-zA-Z]*:/);
  const weight = report.getByRole('row').filter({ hasText: 'Weight (kg)' });
  await expect(weight.getByRole('cell').nth(1)).toHaveText(/^\d+\.\d{3}$/);
});
