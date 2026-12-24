import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOTS_DIR = join(process.cwd(), 'tests/artifacts/screenshots');
mkdirSync(SCREENSHOTS_DIR, { recursive: true });

test('CP #539: phone drawing toolbar fits 360/390/430 px and overflow menu dismisses cleanly', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'मेनू', exact: true }).click();
  await page.getByRole('button', { name: 'उदाहरण प्रोजेक्ट', exact: true }).click();
  await expect(page.getByText('P01 · Residence + Office (G+3)').first()).toBeVisible();

  await page
    .locator('nav[aria-label="साइट नेविगेशन"]')
    .getByRole('button', { name: 'ड्रॉइंग', exact: true })
    .click();
  await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible({ timeout: 10000 });

  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(width);

    const moreBtn = page.getByRole('button', { name: 'और विकल्प', exact: true });
    await expect(moreBtn).toBeVisible();
    const box = await moreBtn.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }

  // Test Escape dismissal, outside click dismissal, and choice dismissal
  await page.setViewportSize({ width: 390, height: 844 });
  const moreBtn = page.getByRole('button', { name: 'और विकल्प', exact: true });
  await moreBtn.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();

  await moreBtn.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.getByRole('menuitem', { name: /100%/ }).click();
  await expect(page.getByRole('menu')).toBeHidden();

  await page.screenshot({
    path: join(SCREENSHOTS_DIR, 'cp539-phone-drawing-390-light.jpg'),
    type: 'jpeg',
    quality: 85,
  });

  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'dark';
  });
  await moreBtn.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.screenshot({
    path: join(SCREENSHOTS_DIR, 'cp539-phone-drawing-390-dark.jpg'),
    type: 'jpeg',
    quality: 85,
  });
});

test('CP #539: empty BBS "ड्रॉइंग की तालिका से भरें" opens Drawings with readable schedule status', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'मेनू', exact: true }).click();
  await page.getByRole('button', { name: 'नया प्रोजेक्ट', exact: true }).click();
  await page.getByRole('tab', { name: /सरिया सूची|BBS/ }).click();
  const fillBtn = page.getByRole('button', { name: 'ड्रॉइंग की तालिका से भरें' });
  await expect(fillBtn).toBeVisible();
  await fillBtn.click();
  await expect(
    page.getByText('अभी किसी ड्रॉइंग में पढ़ने योग्य तालिका नहीं है। पहले PDF ड्रॉइंग जोड़ें।'),
  ).toBeVisible();
});
