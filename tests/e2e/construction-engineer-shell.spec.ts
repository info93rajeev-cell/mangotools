import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectAccessible(page: Page, maxWidth: number) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(maxWidth);
  const res = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad).toEqual([]);
}

test.describe('EV-1 Engineer Shell & Full Sample Project', () => {
  test('Start screen in Hindi shows compact bar without English clutter, and loads full Sample at 390px and 1366px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/construction-project-planner');

    const root = page.locator('[data-planner-root]');
    await expect(page.getByRole('heading', { name: 'आप कौन हैं?' })).toBeVisible();
    await expect(root.getByRole('button', { name: 'मेनू', exact: true })).toBeVisible();
    await expect(root.getByRole('button', { name: 'Sample Project' })).toHaveCount(0);
    await expect(root.getByRole('button', { name: 'New project' })).toHaveCount(0);
    await expect(root.getByRole('button', { name: 'Backup / Restore' })).toHaveCount(0);
    await expectAccessible(page, 390);

    // Load Sample Project via Menu
    await page.getByRole('button', { name: 'मेनू', exact: true }).click();
    await page.getByRole('button', { name: 'उदाहरण प्रोजेक्ट', exact: true }).click();
    await expect(page.getByText('P01 · Residence + Office (G+3)').first()).toBeVisible();
    await expect(page.getByText('उदाहरण', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('G+3 · 4 मंज़िल').first()).toBeVisible();

    // Group switch visible at top on 390px
    await expect(page.getByRole('button', { name: 'इंजीनियरिंग', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'साइट', exact: true })).toBeVisible();

    // Engineering bottom bar on mobile (390px)
    const nav = page.locator('nav[aria-label="साइट नेविगेशन"]');
    await expect(nav.getByRole('button', { name: 'प्रोजेक्ट', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'ड्रॉइंग', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'हिस्से', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'सरिया सूची', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'और', exact: true })).toBeVisible();

    // Switch to साइट group on 390px -> bottom bar switches cleanly
    await page.getByRole('button', { name: 'साइट', exact: true }).click();
    await expect(nav.getByRole('button', { name: 'आज', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'काम', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'मज़दूर', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'सामान', exact: true })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'पैसा', exact: true })).toBeVisible();
    await expectAccessible(page, 390);

    // Switch back to इंजीनियरिंग -> Drawings opens real rendered PDF canvas with zero missing alerts
    await page.getByRole('button', { name: 'इंजीनियरिंग', exact: true }).click();
    await nav.getByRole('button', { name: 'ड्रॉइंग', exact: true }).click();
    await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('alert')).toHaveCount(0);

    // Reload at 390px -> keeps sample project
    await page.reload();
    await expect(page.getByText('P01 · Residence + Office (G+3)').first()).toBeVisible();

    // Tablet 768px: all 5 tabs fit within viewport without clipping
    await page.setViewportSize({ width: 768, height: 1024 });
    const revTabBox = await page
      .getByRole('tab', { name: 'बदलाव और रिपोर्ट', exact: true })
      .boundingBox();
    expect(revTabBox).not.toBeNull();
    expect((revTabBox?.x ?? 0) + (revTabBox?.width ?? 0)).toBeLessThanOrEqual(768);
    await expectAccessible(page, 768);

    // Desktop 1366px: 5 segmented tabs in each group + English switch
    await page.setViewportSize({ width: 1366, height: 800 });
    await expect(page.getByRole('tab', { name: 'प्रोजेक्ट', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'ड्रॉइंग', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'कंक्रीट और सरिया', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'सरिये की सूची (BBS)', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'बदलाव और रिपोर्ट', exact: true })).toBeVisible();
    await expectAccessible(page, 1366);

    await page.getByRole('button', { name: 'साइट', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'आज', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'काम', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'मज़दूर', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'सामान', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'पैसा', exact: true })).toBeVisible();

    // Dark theme contrast check + English toggle
    await page.getByRole('button', { name: 'इंजीनियरिंग', exact: true }).click();
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Project Setup', exact: true })).toBeVisible();
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    });
    await expectAccessible(page, 1366);
  });
});
