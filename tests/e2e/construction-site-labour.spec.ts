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
  await page.getByRole('textbox', { name: /प्रोजेक्ट का नाम/ }).fill('सीपी-7 मज़दूर घर');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-area').fill('1000');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.getByRole('button', { name: /G\+1/ }).click();
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-start-date').fill('2027-01-04');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.locator('#cp-wizard-budget').fill('2500000');
  await page.getByRole('button', { name: 'आगे बढ़ें' }).click();
  await page.getByRole('button', { name: 'बिना ड्रॉइंग योजना बनाएँ' }).click();
}

async function captureLabourThemePair(
  page: Page,
  vp: { label: string; width: number },
  lang: 'hi' | 'en',
) {
  const heading = page.getByRole('heading', {
    name: lang === 'hi' ? 'मज़दूर, हाज़िरी और वेतन' : 'Workers, attendance and wages',
  });
  if ((await heading.count()) === 0) {
    const toggleBtn = lang === 'hi' ? 'हिंदी' : 'English';
    await page.getByRole('button', { name: toggleBtn, exact: true }).click();
  }
  await expect(heading).toBeVisible();
  for (const theme of ['light', 'dark'] as const) {
    await setTheme(page, theme);
    await assertAccessibleAndNoOverflow(page, vp.width);
    await captureJpeg(page, `cp7-labour-${vp.label}-${theme}-${lang}.jpg`);
  }
}

async function captureLabourMatrix(page: Page) {
  for (const vp of [
    { label: '360', width: 360, height: 800 },
    { label: '768', width: 768, height: 900 },
    { label: '1366', width: 1366, height: 768 },
  ] as const) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const lang of ['hi', 'en'] as const) {
      await captureLabourThemePair(page, vp, lang);
    }
  }
}

test('CP-7 labour attendance, mark-all, overtime, payments balance, deactivate, reload & screenshots', async ({
  page,
}) => {
  test.slow(); // Many theme, language and width combinations are checked with axe.
  await page.setViewportSize({ width: 360, height: 800 });
  await setupOwnerProject(page);
  await setTheme(page, 'light');

  // Open Labour tab ("मज़दूर")
  await page.getByRole('button', { name: 'मज़दूर', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'मज़दूर, हाज़िरी और वेतन' })).toBeVisible();

  // Add two workers: Ram (900) and Sita (600)
  await page.getByRole('button', { name: 'मज़दूर जोड़ें' }).click();
  await page.getByLabel('मज़दूर का नाम').fill('राम प्रसाद');
  await page.locator('#cp-worker-wage').fill('900');
  await page.getByRole('button', { name: 'मज़दूर सहेजें' }).click();

  await page.getByRole('button', { name: 'मज़दूर जोड़ें' }).click();
  await page.getByLabel('मज़दूर का नाम').fill('सीता देवी');
  await page.getByRole('button', { name: 'मज़दूर / हेल्पर' }).click();
  await page.locator('#cp-worker-wage').fill('600');
  await page.getByRole('button', { name: 'मज़दूर सहेजें' }).click();

  // Mark Sita half first, then tap "सब पूरा" -> only Ram gets filled Full
  await page.getByRole('group', { name: 'सीता देवी' }).getByRole('button', { name: 'आधा' }).click();
  await page.getByRole('button', { name: 'सब पूरा' }).click();
  await expect(
    page.getByRole('group', { name: 'राम प्रसाद' }).getByRole('button', { name: 'पूरा' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('group', { name: 'सीता देवी' }).getByRole('button', { name: 'आधा' }),
  ).toHaveAttribute('aria-pressed', 'true');

  // Open overtime for Ram -> enter 2 hrs @ ₹150
  const ramRow = page.locator('[data-worker-row]').first();
  await ramRow.getByRole('button', { name: '+ ओवरटाइम' }).click();
  await ramRow.getByLabel('ओवरटाइम (घंटे)').fill('2');
  await ramRow.getByLabel('प्रति घंटा दर (₹)').fill('150');
  await ramRow.getByRole('button', { name: 'ओवरटाइम सहेजें' }).click();

  // Switch to Balances & Payments -> record ₹1500 advance to Ram (earned 900 + 300 = 1200 -> एडवांस बाकी: ₹300)
  await page.getByRole('tab', { name: 'भुगतान और हिसाब' }).click();
  await expect(page.getByText('देना है: ₹1,200')).toBeVisible();
  // Nobody is chosen for the person paying.
  await page.locator('[data-pay-worker]').first().click();
  await page.getByRole('combobox', { name: 'प्रकार' }).selectOption('advance');
  await page.locator('#cp-pay-amount').fill('1500');
  await page.getByRole('button', { name: 'भुगतान सहेजें' }).click();
  await expect(page.getByText('एडवांस बाकी: ₹300')).toBeVisible();
  await expect(page.getByText('देना है: ₹300')).toBeVisible();

  // Removing worker with records deactivates cleanly
  const sitaCard = page.locator('[data-balance-worker]').nth(1);
  await sitaCard.getByRole('button', { name: 'हटाएँ / बंद करें' }).click();
  await expect(sitaCard.getByText(/निष्क्रिय \(inactive\) किया जाएगा/)).toBeVisible();
  await sitaCard.getByRole('button', { name: 'हाँ, हटाएँ' }).click();
  await expect(sitaCard.getByText('निष्क्रिय')).toBeVisible();

  // Verify Weekly Wage Sheet + reload persistence
  await page.getByRole('tab', { name: 'साप्ताहिक शीट' }).click();
  await expect(page.getByRole('heading', { name: /साप्ताहिक मज़दूरी शीट/ })).toBeVisible();
  await expect(page.getByRole('cell', { name: /राम प्रसाद/ })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'मज़दूर', exact: true }).click();
  await expect(
    page.getByRole('group', { name: 'राम प्रसाद' }).getByRole('button', { name: 'पूरा' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await captureLabourMatrix(page);
});
