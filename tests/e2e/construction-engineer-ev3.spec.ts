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

test.describe('EV-3 Members (Concrete & Rebar) and BBS & Quantities', () => {
  test('renders Hindi Concrete & Rebar with quick switch, live SVG preview, linked sheet navigation, and BBS charts/shapes/links at 390px and 1366px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 860 });
    await page.goto('/construction-project-planner');
    await page.getByRole('button', { name: 'मेनू', exact: true }).click();
    await page.getByRole('button', { name: 'उदाहरण प्रोजेक्ट', exact: true }).click();
    await expect(page.getByText('P01 · Residence + Office (G+3)').first()).toBeVisible();

    // Open Concrete & Rebar in Hindi
    await page.getByRole('tab', { name: 'कंक्रीट और सरिया', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'नया हिस्सा' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'लाइव सेक्शन चित्र' })).toBeVisible();

    // Quick switch to B7 Beam Design and verify linked S-02 chip + live SVG update
    await page.getByRole('button', { name: 'B7 - Beam Design (3.6 m)', exact: true }).click();
    await expect(page.getByRole('heading', { name: /हिस्सा बदलें: B7 - Beam Design/ })).toBeVisible();
    await page.getByLabel('चौड़ाई (mm)', { exact: true }).fill('320');
    await expect(page.locator('section[aria-label="लाइव सेक्शन चित्र"]')).toContainText('320 × 450');

    await expectAccessible(page, 1366);
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    });
    await expectAccessible(page, 1366);
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'light';
    });

    // Open BBS & Quantities in Hindi: check KPI summary, diameter donut SVG, shape gallery, and drawing back-link
    await page.getByRole('tab', { name: 'सरिये की सूची (BBS)', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'सरिये की सूची और मात्रा (BBS)' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'व्यास अनुसार वज़न' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'बार आकार (Bar Shapes)' })).toBeVisible();

    // Filter BBS by member type and verify back-link to Drawing works
    await page.getByLabel('प्रकार फ़िल्टर').selectOption('beam');
    const bbsTable = page.getByRole('table', { name: 'सरिये की सूची और मात्रा (BBS)' });
    await expect(bbsTable).toContainText('B7 - Beam Design');
    await expect(bbsTable).not.toContainText('F1 - Footing Set');

    // Click S-02 sheet button inside BBS table -> jumps back to Drawings with S-02 open!
    await bbsTable.locator('button[aria-expanded="false"]').first().click();
    await bbsTable.getByRole('button', { name: 'S-02' }).first().click();
    await expect(page.getByRole('combobox', { name: 'शीट चुनें' })).toHaveValue('s-02');
    await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible({ timeout: 10000 });

    // Mobile 390px: check Concrete & Rebar + BBS cards with zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .locator('nav[aria-label="साइट नेविगेशन"]')
      .getByRole('button', { name: 'हिस्से', exact: true })
      .click();
    await expectAccessible(page, 390);
    await page
      .locator('nav[aria-label="साइट नेविगेशन"]')
      .getByRole('button', { name: 'सरिया सूची', exact: true })
      .click();
    await expect(
      page.getByRole('region', { name: 'सरिये की सूची और मात्रा (BBS)' }).locator('article').first(),
    ).toBeVisible();
    await expectAccessible(page, 390);
  });
});
