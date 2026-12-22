import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const SCREENSHOTS_DIR = join(process.cwd(), 'tests/artifacts/screenshots');
mkdirSync(SCREENSHOTS_DIR, { recursive: true });

async function expectAccessible(page: Page, maxWidth: number) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(maxWidth);
  const res = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad).toEqual([]);
}

test('CP-19 work slip (काम की पर्ची) opens cleanly in Hindi/English, light/dark, 390/1366 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'मेनू', exact: true }).click();
  await page.getByRole('button', { name: 'उदाहरण प्रोजेक्ट', exact: true }).click();
  await expect(page.getByText('P01 · Residence + Office (G+3)').first()).toBeVisible();

  await page.getByRole('button', { name: 'साइट', exact: true }).click();
  await page.getByRole('tab', { name: /3D प्रगति/ }).click();
  await expect(page.getByRole('heading', { name: 'घर की प्रगति 3D में' })).toBeVisible();

  // Filter to ground floor, kitchen, masonry & finishes
  await page.getByRole('button', { name: 'भूतल', exact: true }).click();
  await page.getByLabel('कमरा चुनें').selectOption('r0');
  await page.getByRole('button', { name: 'दीवार व फ़र्श', exact: true }).click();

  await page.getByRole('button', { name: 'काम की पर्ची', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'काम की पर्ची', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('रसोई');
  await expect(dialog).toContainText('दीवार व फ़र्श');
  await expect(dialog).not.toContainText('₹');
  await expect(dialog).not.toContainText('सदस्य');

  await expectAccessible(page, 1366);
  await page.screenshot({
    path: join(SCREENSHOTS_DIR, 'cp19-work-slip-1366-light-hi.jpg'),
    type: 'jpeg',
    quality: 85,
  });

  // Dark mode + 390 px phone
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'dark';
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  await page.screenshot({
    path: join(SCREENSHOTS_DIR, 'cp19-work-slip-390-dark-hi.jpg'),
    type: 'jpeg',
    quality: 85,
  });

  // Close, switch to List mode (no WebGL snapshot path), verify slip still opens
  await dialog.getByRole('button', { name: 'बंद करें', exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'light';
  });
  await page.getByRole('button', { name: 'सूची', exact: true }).click();
  await page.getByRole('button', { name: 'काम की पर्ची', exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('बिना 3D चित्र के काम की सूची नीचे दी गई है।');

  // On paper only the slip is printed, not the project papers behind it.
  await page.emulateMedia({ media: 'print' });
  await expect(dialog.getByText('बिना 3D चित्र के काम की सूची नीचे दी गई है।')).toBeVisible();
  await expect(page.getByText('Saved members').first()).toBeHidden();
});
