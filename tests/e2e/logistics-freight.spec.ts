import { expect, type Page, test } from '@playwright/test';
import { copiedTexts, openTool, stubClipboard } from '../support/tool-page.ts';

async function quote(page: Page, rate: string, other: string) {
  await page.getByLabel('Enable cost estimate').check();
  await page.getByLabel('Freight rate', { exact: true }).fill(rate);
  await page.getByLabel('Other charges', { exact: true }).fill(other);
}

async function outputs(page: Page, total: string) {
  await page.getByRole('button', { name: 'Copy Summary', exact: true }).click();
  expect((await copiedTexts(page))[0]).toContain(total);
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.printed = 'true';
    };
  });
  await page.getByRole('button', { name: 'Print / Save PDF', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'true');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('pre:visible')).toContainText(total);
  await page.emulateMedia({ media: 'screen' });
}
test('pallet freight counts every loaded pallet including tare and rejects fractional counts', async ({
  page,
}) => {
  await stubClipboard(page);
  await openTool(page, 'pallet-loading-calculator');
  const area = page.locator('[data-pallet-loading-workspace]');
  await quote(page, '100', '30');
  const count = page.getByLabel('Number of pallets');
  await count.fill('2');
  await page.getByLabel('Minimum charge', { exact: true }).fill('250');
  await expect(area).toContainText('₹ 280');
  await count.fill('2.5');
  await expect(area.getByRole('alert')).toContainText(/whole number/);
  await expect(area.getByRole('alert')).toHaveAttribute(
    'data-error-code',
    'LOGISTICS_PALLET_COUNT_NOT_WHOLE',
  );
  await expect(area).not.toContainText('₹ 280');
  await count.fill('2');
  await page.getByLabel('Rate basis', { exact: true }).selectOption('per-kg');
  await page.getByLabel('Freight rate', { exact: true }).fill('3.25');
  await page.getByLabel('Other charges', { exact: true }).fill('75');
  await expect(area).toContainText('914 kg gross');
  await expect(area).toContainText('₹ 3,045.50');
  await outputs(page, '3,045.50');
  await page.getByLabel('Rate basis', { exact: true }).selectOption('per-cbm');
  await page.getByLabel('Freight rate', { exact: true }).fill('1000');
  await expect(area).toContainText('₹ 3,300.60');
  await page.getByLabel('Show weight in results').uncheck();
  await expect(page.locator('[aria-labelledby=pallet-results-title]')).not.toContainText(
    'Gross Weight',
  );
});
test('volumetric freight uses the greater weight and includes the current quote in print and copy', async ({
  page,
}) => {
  await stubClipboard(page);
  await openTool(page, 'volumetric-weight-calculator');
  const area = page.locator('[data-volumetric-weight-workspace]');
  await expect(area.locator('[data-billing-note]')).toContainText('round');
  await quote(page, '20', '15');
  await expect(area).toContainText('41.575 kg chargeable');
  await expect(area).toContainText('₹ 846.50');
  await page.getByLabel('Package 1 weight').fill('50');
  await page.getByLabel('Package 1 weight').blur();
  await expect(area).toContainText('68.5 kg chargeable');
  await expect(area).toContainText('₹ 1,385');
  await outputs(page, '1,385');
  await page.getByLabel('Rate basis', { exact: true }).selectOption('per-cbm');
  await page.getByLabel('Freight rate', { exact: true }).fill('10000');
  await expect(area).toContainText('₹ 2,093.75');
});
