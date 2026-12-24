import { mkdirSync } from 'node:fs';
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
  await page.getByRole('textbox', { name: /प्रोजेक्ट का नाम/ }).fill('सीपी-6 टेस्ट घर');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-area').fill('1000');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.getByRole('button', { name: /G \(सिर्फ़ भूतल\)/ }).click();
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-start-date').fill('2026-12-01');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-budget').fill('2500000');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.getByRole('button', { name: 'बिना ड्रॉइंग योजना बनाएँ' }).click();
}

async function captureStagesThemePair(
  page: Page,
  vp: { label: string; width: number },
  lang: 'hi' | 'en',
) {
  const heading = page.getByRole('heading', {
    name: lang === 'hi' ? 'काम और चरण योजना' : 'Work stages path',
  });
  if ((await heading.count()) === 0) {
    const toggleBtn = lang === 'hi' ? 'हिंदी' : 'English';
    await page.getByRole('button', { name: toggleBtn, exact: true }).click();
  }
  await expect(heading).toBeVisible();
  for (const theme of ['light', 'dark'] as const) {
    await setTheme(page, theme);
    await assertAccessibleAndNoOverflow(page, vp.width);
    await captureJpeg(page, `cp6-stages-${vp.label}-${theme}-${lang}.jpg`);
  }
}

async function captureStagesMatrix(page: Page) {
  for (const vp of [
    { label: '360', width: 360, height: 800 },
    { label: '768', width: 768, height: 900 },
    { label: '1366', width: 1366, height: 768 },
  ] as const) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const lang of ['hi', 'en'] as const) {
      await captureStagesThemePair(page, vp, lang);
    }
  }
}

test('CP-6 stages workflow: hold gate, waitDays rule, predecessor warning, reload and screenshots', async ({
  page,
}) => {
  test.slow(); // Twelve theme, language and width combinations are checked with axe.
  await page.setViewportSize({ width: 360, height: 800 });
  await setupOwnerProject(page);
  await setTheme(page, 'light');

  // Open Stages ("काम") directly from Today hero CTA
  await page.getByRole('button', { name: 'इस चरण के काम खोलें' }).click();
  await expect(page.getByRole('heading', { name: 'काम और चरण योजना' })).toBeVisible();
  await expect(page.getByText(/बिना रुकावट का सबसे तेज़ अनुमान/)).toBeVisible();

  // Hold stage: "approvals" must show hold notice and require all checks + manual engineer name
  const approvalsCard = page.locator('[data-stage-id="approvals"]');
  await approvalsCard.getByRole('button', { name: /नक्शा पास और ज़मीन के कागज़/ }).click();
  await expect(approvalsCard.getByText(/रुकिए। आगे बढ़ने से पहले इंजीनियर से जाँच कराएँ/)).toBeVisible();
  await approvalsCard.getByRole('button', { name: 'काम शुरू करें' }).click();
  await expect(approvalsCard.getByText(/चेतावनी: इससे पहले के ये काम/)).toBeVisible();
  await approvalsCard.getByRole('button', { name: 'चेतावनी समझकर फिर भी शुरू करें' }).click();

  await approvalsCard.getByRole('button', { name: 'काम पूरा करें' }).click();
  await expect(approvalsCard.getByRole('alert')).toContainText('सभी जाँच टिक करें');

  await approvalsCard.getByLabel('ज़मीन के कागज़ और सीमा की नाप सही है').check();
  await approvalsCard.getByLabel('स्थानीय निकाय से नक्शा पास है').check();
  await approvalsCard.getByLabel(/ठेकेदार से लिखित समझौता/).check();
  await approvalsCard.getByRole('button', { name: 'काम पूरा करें' }).click();
  await expect(approvalsCard.getByRole('alert')).toContainText('इंजीनियर का नाम लिखें');
  await expect(approvalsCard.getByLabel('साइट इंजीनियर का नाम')).toBeFocused();

  await approvalsCard.getByLabel('साइट इंजीनियर का नाम').fill('आर. के. गुप्ता');
  await approvalsCard.getByText('और जानकारी').click();
  await approvalsCard.getByLabel('नोट / टिप्पणी').fill('नगर निगम स्वीकृति मिली');
  await approvalsCard.getByRole('button', { name: 'काम पूरा करें' }).click();
  await expect(approvalsCard.getByText('पूरा हुआ')).toBeVisible();
  await expect(approvalsCard.getByRole('button', { name: /अगला काम खोलें/ })).toBeVisible();

  // Prop removal waitDays safety gate (< 14 requires engineer name; >= 14 saves cleanly)
  await page.locator('[data-phase="structure"]').click();
  const propCard = page.locator('[data-stage-id="prop-removal@0"]');
  await propCard.getByRole('button', { name: /छत की बल्ली और शटरिंग खोलना/ }).click();
  await expect(propCard.getByLabel('असली समाप्ति तारीख़')).toHaveCount(0);
  await propCard.getByRole('button', { name: 'काम शुरू करें' }).click();
  await expect(propCard.getByRole('alert')).toContainText('छत की ढलाई अभी पूरी दर्ज नहीं है');
  await propCard.getByLabel('पहले प्रतीक्षा के दिन').fill('10');
  await propCard.getByRole('button', { name: 'दिन और प्रतीक्षा सहेजें' }).click();
  await expect(propCard.getByRole('alert').filter({ hasText: '14 दिन से कम' })).toBeVisible();

  await propCard.getByLabel('पहले प्रतीक्षा के दिन').fill('21');
  await propCard.getByRole('button', { name: 'दिन और प्रतीक्षा सहेजें' }).click();
  await expect(propCard.getByRole('status')).toContainText('समय बदलाव सहेजा गया');

  // Reload persistence check
  await page.reload();
  await page.getByRole('button', { name: 'काम', exact: true }).click();
  await expect(page.locator('[data-stage-id="approvals"]').getByText('पूरा हुआ')).toBeVisible();
  await page.locator('[data-phase="structure"]').click();
  await expect(
    page.locator('[data-stage-id="prop-removal@0"]').getByText(/प्रतीक्षा: 21 दिन/),
  ).toBeVisible();
  await page.locator('[data-phase="prepare"]').click();

  // Ensure current active stage is expanded cleanly for viewport/theme/lang screenshots
  await expect(page.locator('[data-stage-id="design"] button').first()).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await captureStagesMatrix(page);
});
