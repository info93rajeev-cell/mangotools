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

async function completeOwnerWizard(page: Page) {
  await expect(page.getByRole('heading', { name: 'आप कौन हैं?' })).toBeVisible();
  await captureJpeg(page, 'cp5-start-360-light-hi.jpg');
  await page.getByRole('button', { name: /घर मालिक/ }).click();

  await expect(page.getByRole('heading', { name: /प्रोजेक्ट का नाम/ })).toBeVisible();
  await page.getByRole('textbox', { name: /प्रोजेक्ट का नाम/ }).fill('राम नगर घर');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();

  await page.getByRole('button', { name: /गज़/ }).click();
  await page.locator('#cp-wizard-area').fill('100');
  await expect(page.getByText(/900 sq ft/)).toBeVisible();
  await captureJpeg(page, 'cp5-wizard-360-light-hi.jpg');
  await page.getByRole('button', { name: 'वर्ग फुट (sq ft)' }).click();
  await page.locator('#cp-wizard-area').fill('1000');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();

  await page.getByRole('button', { name: /G\+1/ }).click();
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();

  await page.locator('#cp-wizard-start-date').fill('2027-01-04');
  await expect(page.getByText('4 जनवरी 2027')).toBeVisible();
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();

  await page.locator('#cp-wizard-budget').fill('2500000');
  await expect(page.getByText('₹25,00,000')).toBeVisible();
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();

  await page.getByRole('button', { name: 'छोड़ें और योजना बनाएँ' }).click();
}

async function createLegacyV2BackupJson(
  browser: import('@playwright/test').Browser,
): Promise<string> {
  const ctx = await browser.newContext({ acceptDownloads: true });
  const setupPage = await ctx.newPage();
  await setupPage.goto('/construction-project-planner');
  await setupPage.getByRole('button', { name: 'Sample Project', exact: true }).click();
  await setupPage.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
  await setupPage
    .getByRole('button', { name: 'Edit F1 - Footing Set (F1-F6)', exact: true })
    .click();
  await setupPage.getByLabel('Identical member count', { exact: true }).fill('13');
  await setupPage.getByRole('checkbox', { name: /I checked all member inputs/ }).check();
  await setupPage.getByRole('button', { name: 'Calculate and save new revision' }).click();
  await expect(setupPage.getByText('Calculation saved as a new revision.')).toBeVisible();

  await setupPage.getByRole('button', { name: 'Backup / Restore', exact: true }).click();
  const dialog = setupPage.getByRole('dialog', { name: 'Backup / Restore', exact: true });
  const includeDrawings = dialog.getByRole('checkbox', { name: /Include uploaded drawing sheets/ });
  if (await includeDrawings.isChecked()) {
    await includeDrawings.uncheck();
  }
  const dlPromise = setupPage.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Export Project (.json)', exact: true }).click();
  const dlPath = await (await dlPromise).path();
  if (!dlPath) throw new Error('Expected exported sample JSON path');
  const raw = JSON.parse(readFileSync(dlPath, 'utf8')) as {
    schemaVersion: number;
    exportedAt: string;
    project: Record<string, unknown>;
  };
  await ctx.close();

  raw.schemaVersion = 2;
  raw.project.schemaVersion = 2;
  raw.project.id = 'legacy-v2-project';
  raw.project.name = 'Legacy Villa Project';
  raw.project.createdAt = '2026-11-10T10:00:00.000Z';
  delete raw.project.site;
  return JSON.stringify(raw);
}

test('CP-5 homeowner onboarding, reload persistence, mobile/desktop nav, and multi-viewport screenshots', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/construction-project-planner');
  await setTheme(page, 'light');

  await completeOwnerWizard(page);

  await expect(
    page.getByRole('heading', { name: 'नक्शा, मिट्टी जाँच और स्ट्रक्चर ड्रॉइंग' }),
  ).toBeVisible();
  await expect(page.getByText(/4 जनवरी 2027 – 25 जनवरी 2027/)).toBeVisible();
  await expect(page.getByText(/बिना रुकावट का सबसे तेज़ अनुमान/)).toBeVisible();
  await expect(page.getByText(/₹0 \/ ₹25,00,000/)).toBeVisible();
  await expect(page.getByText(/इसी ब्राउज़र में सुरक्षित रहता है/)).toBeVisible();
  await expect(page.getByText(/यह योजना का अनुमान है/)).toBeVisible();

  const touchHeight = await page
    .getByRole('button', { name: 'इस चरण के काम खोलें' })
    .evaluate((el) => el.getBoundingClientRect().height);
  expect(touchHeight).toBeGreaterThanOrEqual(44);
  const bodyFontPx = await page
    .getByText(/इसी ब्राउज़र में सुरक्षित रहता है/)
    .evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  expect(bodyFontPx).toBeGreaterThanOrEqual(16);

  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Open saved project' })).not.toHaveValue('');
  await expect(
    page.getByRole('heading', { name: 'नक्शा, मिट्टी जाँच और स्ट्रक्चर ड्रॉइंग' }),
  ).toBeVisible();

  // Check mobile bottom bar and "और" drawer
  await page.getByRole('button', { name: 'और', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'अन्य विभाग' })).toBeVisible();
  await page
    .getByRole('dialog', { name: 'अन्य विभाग' })
    .getByRole('button', { name: 'ड्रॉइंग' })
    .click();
  await expect(page.getByRole('heading', { name: 'Drawings & Scope' })).toBeVisible();
  await page.getByRole('button', { name: 'आज', exact: true }).click();

  // Capture all 12 required Today Home JPEG screenshots (360, 768, 1366 x light/dark x hi/en)
  for (const vp of [
    { label: '360', width: 360, height: 800 },
    { label: '768', width: 768, height: 900 },
    { label: '1366', width: 1366, height: 768 },
  ] as const) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const lang of ['hi', 'en'] as const) {
      await page
        .getByRole('button', { name: lang === 'hi' ? 'हिंदी' : 'English', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: lang === 'hi' ? 'इस चरण के काम खोलें' : 'Open this stage' }),
      ).toBeVisible();
      for (const theme of ['light', 'dark'] as const) {
        await setTheme(page, theme);
        await assertAccessibleAndNoOverflow(page, vp.width);
        await captureJpeg(page, `cp5-home-${vp.label}-${theme}-${lang}.jpg`);
      }
    }
  }

  // Language switch remembered across reload
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Open this stage' })).toBeVisible();
});

test('CP-5 preserves old v2 projects with members, BBS and revisions and clears 7-day backup alert on export', async ({
  page,
  browser,
}) => {
  const legacyV2Payload = await createLegacyV2BackupJson(browser);
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'Backup / Restore', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Backup / Restore', exact: true });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'legacy-v2.json',
    mimeType: 'application/json',
    buffer: Buffer.from(legacyV2Payload, 'utf8'),
  });
  await expect(dialog).toBeHidden();

  // Existing v2 project opens in Engineer view with Project Setup, Concrete & Rebar, BBS and Revisions
  await expect(page.getByRole('textbox', { name: 'Project name', exact: true })).toHaveValue(
    'Legacy Villa Project',
  );
  await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Edit F1 - Footing Set (F1-F6)', exact: true }),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'BBS & Quantities', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'F1 - Footing Set (F1-F6)' }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Revisions & Reports', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Identical member count' })).toBeVisible();

  // Switch role to Homeowner -> Today shows 7-day overdue backup reminder for old createdAt
  await page.getByRole('button', { name: /Switch to Homeowner|घर मालिक व्यू में देखें/ }).click();
  await expect(
    page.getByText(/7 दिन से बैकअप नहीं लिया गया|No backup in the last 7 days/),
  ).toBeVisible();

  // Exporting backup clears the 7-day reminder
  const downloadPromise = page.waitForEvent('download');
  await page
    .getByRole('button', { name: /बैकअप डाउनलोड करें|Download backup/ })
    .first()
    .click();
  const backupDialog = page.getByRole('dialog', { name: 'Backup / Restore', exact: true });
  const exportDrawings = backupDialog.getByRole('checkbox', {
    name: /Include uploaded drawing sheets/,
  });
  if (await exportDrawings.isChecked()) {
    await exportDrawings.uncheck();
  }
  await backupDialog.getByRole('button', { name: 'Export Project (.json)', exact: true }).click();
  const path = await (await downloadPromise).path();
  expect(path).toBeTruthy();
  const exported = readFileSync(path ?? '', 'utf8');
  expect(exported).toContain('Legacy Villa Project');
  await backupDialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(
    page.getByText(/7 दिन से बैकअप नहीं लिया गया|No backup in the last 7 days/),
  ).toHaveCount(0);

  // Switch back to Engineer -> existing tabs & data remain intact
  await page.getByRole('button', { name: /इंजीनियर व्यू खोलें|Switch to Engineer/ }).click();
  await page.getByRole('tab', { name: 'BBS & Quantities', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'F1 - Footing Set (F1-F6)' }).first()).toBeVisible();
});
