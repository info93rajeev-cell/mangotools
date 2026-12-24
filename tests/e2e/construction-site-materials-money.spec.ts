import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const SCREENSHOTS_DIR = join(process.cwd(), 'tests/artifacts/screenshots');
mkdirSync(SCREENSHOTS_DIR, { recursive: true });

async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  await page.evaluate((nextTheme) => {
    localStorage.setItem('mt.theme', nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, theme);
  await page.waitForTimeout(200);
}

async function assertAccessibleAndNoOverflow(page: Page, maxWidth: number) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(maxWidth);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const serious = result.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious).toEqual([]);
}

async function captureJpeg(page: Page, fileName: string) {
  await page.mouse.move(0, 0);
  const vp = page.viewportSize();
  const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  if (vp && vp.width < 768 && docHeight > vp.height) {
    await page.setViewportSize({ width: vp.width, height: docHeight });
  }
  await page.screenshot({
    path: join(SCREENSHOTS_DIR, fileName),
    type: 'jpeg',
    quality: 88,
    fullPage: true,
  });
  if (vp && vp.width < 768 && docHeight > vp.height) {
    await page.setViewportSize(vp);
  }
}

async function setupOwnerProject(page: Page) {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: /घर मालिक/ }).click();
  await page.getByRole('textbox', { name: /प्रोजेक्ट का नाम/ }).fill('सीपी-8 सामान पैसा घर');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-area').fill('1000');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.getByRole('button', { name: /G\+1/ }).click();
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-start-date').fill('2026-12-01');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-budget').fill('2500000');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.getByRole('button', { name: 'बिना ड्रॉइंग योजना बनाएँ' }).click();
}

const cementLeft = (page: Page) =>
  page.locator('[data-stock-table] tbody tr').filter({ hasText: 'सीमेंट' }).locator('td').last();

async function recordMaterialsScenario(page: Page) {
  await page.getByRole('button', { name: 'सामान', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'सामान और स्टॉक' })).toBeVisible();

  await page.getByRole('button', { name: 'सामान आया', exact: true }).click();
  await page.getByRole('button', { name: 'सीमेंट', exact: true }).click();
  await page.locator('#cp-mat-qty').fill('50');
  await page.locator('#cp-mat-amount').fill('20400.50');
  await page.locator('[data-paid-mode="part"]').click();
  await page.locator('#cp-mat-part').fill('10,000');
  await page.getByText('और जानकारी (वैकल्पिक)').click();
  await page.locator('#cp-mat-supplier').fill('Gupta Traders');
  await page.getByRole('button', { name: 'सामान सहेजें' }).click();
  await expect(cementLeft(page)).toHaveText('50');

  await page.getByRole('button', { name: 'सामान लगा', exact: true }).click();
  await page.locator('#cp-mat-qty').fill('18');
  await page.getByRole('button', { name: 'सामान सहेजें' }).click();
  await expect(cementLeft(page)).toHaveText('32');

  await page.getByRole('button', { name: 'सामान लगा', exact: true }).click();
  await page.getByRole('button', { name: 'बर्बाद', exact: true }).click();
  await page.locator('#cp-mat-qty').fill('35');
  await page.getByRole('button', { name: 'सामान सहेजें' }).click();
  // More than the records show: asked once, then accepted.
  await expect(page.getByText(/अभी बचा: 32/)).toBeVisible();
  await page.getByRole('button', { name: 'सामान सहेजें' }).click();
  await expect(cementLeft(page)).toHaveText('⚠ -3');
  await expect(page.locator('strong', { hasText: 'सीमेंट' }).first()).toBeVisible();
  await captureJpeg(page, 'cp8-materials-360-light-hi.jpg');
}

async function verifyMoneyAndHomePlan(page: Page) {
  await page.getByRole('button', { name: 'पैसा', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'पैसा, खर्च और बजट' })).toBeVisible();
  await expect(page.getByText(/कमाए गए वेतन का भुगतान है/)).toBeVisible();
  await expect(page.getByText('₹20,400.50').first()).toBeVisible();

  await page.locator('[data-payee="other"]').click();
  await page.locator('#cp-exp-cat').selectOption('equipment');
  await page.locator('#cp-exp-desc').fill('Mixer hire');
  await page.locator('#cp-exp-amount').fill('3500');
  await page.locator('[data-paid-mode="full"]').click();
  await page.getByRole('button', { name: 'खर्च सहेजें' }).click();
  await expect(page.getByText('₹23,900.50').first()).toBeVisible();
  await expect(page.getByText('₹13,500').first()).toBeVisible();
  await expect(page.getByText('₹10,400.50').first()).toBeVisible();

  // Verify CSV exports reuse formula-safe csvCell output & downloadable blobs
  for (const [btnLabel, expectedText] of [
    ['सामान CSV', 'Gupta Traders'],
    ['खर्च CSV', 'Mixer hire'],
  ] as const) {
    const dlPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: btnLabel }).click();
    const path = await (await dlPromise).path();
    expect(path).toBeTruthy();
    expect(readFileSync(path ?? '', 'utf8')).toContain(expectedText);
  }

  // First budget tab ("पहला बजट") powered by estimate.home.plan@1
  await page.getByRole('tab', { name: 'पहला बजट' }).click();
  await expect(page.getByText(/ऑर्डर करने की मात्रा नहीं है/)).toBeVisible();
  await expect(page.getByText('2000 sq ft')).toBeVisible();
  await expect(page.locator('[data-plan-material="cement"]')).toContainText('700 – 1,000');
  await expect(page.getByText('लागत देखने के लिए अपनी बाज़ार दर लिखें (ज़रूरी नहीं)')).toBeVisible();
  await expect(page.locator('[data-plan-material="steel"] input')).toBeVisible();
  await page.locator('#rate-cement').fill('380');
  await expect(page.locator('[data-plan-material="cement"]')).toContainText(
    '₹2,66,000 – ₹3,80,000',
  );
  await expect(page.getByText('₹3,75,000').first()).toBeVisible();
}

async function captureMoneyThemePair(
  page: Page,
  vp: { label: string; width: number },
  lang: 'hi' | 'en',
) {
  const heading = page.getByRole('heading', {
    name: lang === 'hi' ? 'पैसा, खर्च और बजट' : 'Money, spending & budget',
  });
  if ((await heading.count()) === 0) {
    const toggleBtn = lang === 'hi' ? 'हिंदी' : 'English';
    await page.getByRole('button', { name: toggleBtn, exact: true }).click();
  }
  await expect(heading).toBeVisible();
  for (const theme of ['light', 'dark'] as const) {
    await setTheme(page, theme);
    await assertAccessibleAndNoOverflow(page, vp.width);
    await captureJpeg(page, `cp8-money-${vp.label}-${theme}-${lang}.jpg`);
  }
}

test('CP-8 materials stock, money split, first budget estimator, CSV exports, reload & screenshots', async ({
  page,
}) => {
  test.slow(); // Many theme, language and width combinations are checked with axe.
  await page.setViewportSize({ width: 360, height: 800 });
  await setupOwnerProject(page);
  await setTheme(page, 'light');

  await recordMaterialsScenario(page);
  await verifyMoneyAndHomePlan(page);

  await page.reload();
  await page.getByRole('button', { name: 'आज', exact: true }).click();
  await expect(page.getByText('स्टॉक कम या ख़त्म है', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'पैसा', exact: true }).click();
  await expect(page.getByText('₹23,900.50').first()).toBeVisible();
  await expect(page.locator('[data-site-print-summary]')).toContainText('Mixer hire');

  for (const vp of [
    { label: '360', width: 360, height: 800 },
    { label: '768', width: 768, height: 900 },
    { label: '1366', width: 1366, height: 768 },
  ] as const) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const lang of ['hi', 'en'] as const) {
      await captureMoneyThemePair(page, vp, lang);
    }
  }
});
