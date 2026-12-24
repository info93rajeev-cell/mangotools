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

test.describe('EV-4 Site Work Progress, Owner Summary & Revisions/Reports', () => {
  test('links stages, logs inline member work with undo and finish guard, shows owner summary, and renders revisions & print sections', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 860 });
    await page.goto('/construction-project-planner');
    await page.getByRole('button', { name: 'मेनू', exact: true }).click();
    await page.getByRole('button', { name: 'उदाहरण प्रोजेक्ट', exact: true }).click();
    await expect(page.getByText('P01 · Residence + Office (G+3)').first()).toBeVisible();

    // 1. Open Site -> Work in Engineer mode and inspect first-floor columns stage member progress
    await page.getByRole('button', { name: 'साइट', exact: true }).click();
    await page.getByRole('tab', { name: /काम/ }).click();
    const colCard = page.locator('[data-stage-id="columns@1"]');
    await colCard.getByRole('button').first().click();

    await expect(colCard.getByText('इस चरण से जुड़े हिस्से')).toBeVisible();
    await expect(colCard.getByText(/m³ कंक्रीट · .* kg सरिया बाकी/)).toBeVisible();

    // Log 1 piece via inline form, verify done increments, then Undo
    const undoBtns = colCard.getByRole('button', { name: /हटाएँ \(Undo\)/ });
    const initialCount = await undoBtns.count();
    await colCard.getByRole('button', { name: 'आज का काम लिखें', exact: true }).click();
    await colCard.getByLabel('आज पूरे हुए नग').fill('1');
    await colCard.getByRole('button', { name: 'काम दर्ज करें', exact: true }).click();
    await expect(undoBtns).toHaveCount(initialCount + 1);
    await undoBtns.last().click();
    await expect(undoBtns).toHaveCount(initialCount);

    // Log 1 piece again so Owner view sees concrete progress too
    await colCard.getByRole('button', { name: 'आज का काम लिखें', exact: true }).click();
    await colCard.getByLabel('आज पूरे हुए नग').fill('1');
    await colCard.getByRole('button', { name: 'काम दर्ज करें', exact: true }).click();
    await expect(undoBtns).toHaveCount(initialCount + 1);

    // Finish guard: ensure columns stage is in-progress with checklist ticked, then finish -> warns of remaining parts!
    const startBtn = colCard.getByRole('button', { name: 'काम शुरू करें', exact: true });
    if (await startBtn.isVisible()) {
      await startBtn.click();
      const startAnyway = colCard.getByRole('button', { name: 'फिर भी काम शुरू करें' });
      if (await startAnyway.isVisible()) await startAnyway.click();
    }
    const checks = colCard.getByRole('checkbox');
    const checkCount = await checks.count();
    for (let i = 0; i < checkCount; i++) {
      const box = checks.nth(i);
      if (!(await box.isChecked())) await box.check();
    }
    await colCard.getByLabel(/साइट इंजीनियर का नाम/).fill('Er. Sharma');
    await colCard.getByRole('button', { name: 'काम पूरा करें', exact: true }).click();
    await expect(colCard.getByText(/कुछ हिस्से अभी बाकी हैं/)).toBeVisible();
    // Closing with parts left needs a name and a reason.
    const goAhead = 'इंजीनियर की ज़िम्मेदारी पर आगे बढ़ें';
    await colCard.locator('summary', { hasText: goAhead }).click();
    await colCard.getByRole('button', { name: goAhead, exact: true }).click();
    await expect(colCard.getByText('इंजीनियर का पूरा नाम और साफ़ कारण लिखें।')).toBeVisible();
    await colCard.getByRole('button', { name: 'रद्द करें', exact: true }).click();
    await expectAccessible(page, 1366);

    // 2. Switch to Homeowner Today view and check plain-language progress card
    await page.getByRole('button', { name: /घर मालिक/ }).click();
    await expect(page.getByRole('heading', { name: 'साइट हिस्सों की प्रगति' })).toBeVisible();
    await expect(page.getByText(/कंक्रीट पूरा:/)).toBeVisible();
    await expectAccessible(page, 1366);

    // 3. Switch back to Engineer, edit B7 beam to save Rev 2, then open Revisions & Reports
    // The engineer comes back to the site page he left.
    await page.getByRole('button', { name: /इंजीनियर व्यू/ }).click();
    await page.getByRole('button', { name: 'इंजीनियरिंग', exact: true }).click();
    await page.getByRole('tab', { name: 'कंक्रीट और सरिया', exact: true }).click();
    await page.getByRole('button', { name: 'B7 - Beam Design (3.6 m)', exact: true }).click();
    await page.getByLabel('चौड़ाई (mm)', { exact: true }).fill('320');
    await page.getByLabel(/मैंने ड्रॉइंग से सभी इनपुट/).check();
    await page.getByRole('button', { name: 'गणना करें और नया संस्करण सेव करें' }).click();
    await expect(page.getByText(/नया संस्करण गणना के साथ सेव हो गया/)).toBeVisible();

    await page.getByRole('tab', { name: 'बदलाव और रिपोर्ट', exact: true }).click();
    const revRegion = page.getByRole('region', { name: 'बदलाव और रिपोर्ट' });
    await expect(revRegion).toBeVisible();
    await expect(revRegion.getByText('संस्करण तुलना (सेक्शन चित्र)')).toBeVisible();
    await expect(revRegion.getByRole('heading', { name: 'चरण जाँच व इंजीनियर पुष्टि' })).toBeVisible();
    await expect(revRegion.getByRole('heading', { name: 'प्रिंट रिपोर्ट चुनें' })).toBeVisible();

    // Report Builder toggles PrintMemberProgressSection cleanly & Drawing Register includes Status/Marks
    await expect(page.locator('[data-print-member-progress]')).toContainText('B7 - Beam Design');
    await revRegion.getByLabel('चिह्नित हिस्से और साइट प्रगति').uncheck();
    await expect(page.locator('[data-print-member-progress]')).toHaveCount(0);
    await revRegion.getByLabel('चिह्नित हिस्से और साइट प्रगति').check();
    await expect(page.locator('[data-print-member-progress]')).toContainText('F1 - Footing Set');

    // Light + Dark Axe & overflow at 1366px & 390px
    await expectAccessible(page, 1366);
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    });
    await expectAccessible(page, 1366);
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'light';
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await expectAccessible(page, 390);
  });
});
