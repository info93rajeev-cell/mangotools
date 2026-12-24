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

async function openSampleInDrawings(page: Page, viewportWidth: number) {
  await page.setViewportSize({ width: viewportWidth, height: viewportWidth < 600 ? 844 : 800 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'मेनू', exact: true }).click();
  await page.getByRole('button', { name: 'उदाहरण प्रोजेक्ट', exact: true }).click();
  await expect(page.getByText('P01 · Residence + Office (G+3)').first()).toBeVisible();

  if (viewportWidth < 768) {
    await page
      .locator('nav[aria-label="साइट नेविगेशन"]')
      .getByRole('button', { name: 'ड्रॉइंग', exact: true })
      .click();
  } else {
    await page.getByRole('tab', { name: 'ड्रॉइंग', exact: true }).click();
  }
  await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible({ timeout: 10000 });
}

test.describe('EV-2 Interactive Drawing Workspace', () => {
  test('mobile 390px puts drawing first, opens bottom sheet on tap, logs done work across reload, and supports two-corner marking', async ({
    page,
  }) => {
    await openSampleInDrawings(page, 390);

    // Drawing canvas sits above the collapsed Selected Part bar and sheet list
    const canvasBox = await page.locator('canvas[aria-label="Page 1"]').boundingBox();
    const partBarBox = await page.getByRole('button', { name: 'हिस्से का विवरण देखें' }).boundingBox();
    const sheetSidebarBox = await page.locator('aside[aria-label="ड्रॉइंग शीट"]').boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(partBarBox).not.toBeNull();
    expect(sheetSidebarBox).not.toBeNull();
    expect(canvasBox?.y ?? 9999).toBeLessThan(partBarBox?.y ?? 0);
    expect(partBarBox?.y ?? 9999).toBeLessThan(sheetSidebarBox?.y ?? 0);

    // Toolbar controls sit directly above drawing; secondary tools live in the overflow menu on phones
    await expect(page.getByRole('button', { name: 'ज़ूम बढ़ाएँ' })).toBeVisible();
    await page.getByRole('button', { name: 'और विकल्प', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'हिस्सा चिह्नित करें' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText(/नाप अपने आप नहीं पढ़ी जाती/)).toBeVisible();
    await expectAccessible(page, 390);

    // Tapping a marked area on the drawing opens Selected Part bottom sheet
    await page
      .getByRole('button', { name: /C3 - Column Cage/ })
      .first()
      .click();
    const sheetDialog = page.getByRole('dialog');
    await expect(sheetDialog.getByRole('heading', { name: 'C3 - Column Cage' })).toBeVisible();
    await expect(sheetDialog.getByText(/28 में से 14 पूरे, 14 बाकी/)).toBeVisible();
    await expect(sheetDialog.getByText(/बाकी$/).first()).toBeVisible();
    await expect(sheetDialog.getByRole('img', { name: /C3 - Column Cage/ })).toBeVisible();

    // Log today's work and verify persistence + reload
    await sheetDialog.getByRole('button', { name: 'आज का काम लिखें' }).click();
    await sheetDialog.getByLabel('आज पूरे हुए नग').fill('2');
    await sheetDialog.getByRole('button', { name: 'काम दर्ज करें' }).click();
    await expect(sheetDialog.getByText(/28 में से 16 पूरे, 12 बाकी/)).toBeVisible();

    await sheetDialog.getByRole('button', { name: 'बंद करें' }).first().click();
    await page.reload();
    await page
      .locator('nav[aria-label="साइट नेविगेशन"]')
      .getByRole('button', { name: 'ड्रॉइंग', exact: true })
      .click();
    await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'हिस्से का विवरण देखें' }).click();
    await expect(page.getByRole('dialog').getByText(/28 में से 16 पूरे, 12 बाकी/)).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'बंद करें' }).first().click();

    // Two-corner tap to mark a part on 390px (opened from the phone overflow menu)
    await page.getByRole('button', { name: 'और विकल्प', exact: true }).click();
    await page.getByRole('menuitem', { name: 'हिस्सा चिह्नित करें' }).click();
    await expect(page.getByText(/नक्शे पर बॉक्स खींचें/)).toBeVisible();
    const viewport = page.getByLabel(/Drawing viewport/);
    const vBox = await viewport.boundingBox();
    expect(vBox).not.toBeNull();
    if (!vBox) return;
    await page.mouse.click(vBox.x + 60, vBox.y + 60);
    await expect(page.getByText(/पहला कोना तय हो गया/)).toBeVisible();
    await page.mouse.click(vBox.x + 150, vBox.y + 130);
    const assignDialog = page.getByRole('dialog', { name: 'चिह्नित हिस्से को नाम दें' });
    await expect(assignDialog).toBeVisible();
    await assignDialog.getByRole('button', { name: 'मार्क सहेजें' }).click();
    await expect(assignDialog).toBeHidden();
  });

  test('desktop 1366px shows 3 columns, filters marks, creates a new marked member, edits, opens BBS, and passes light/dark Axe', async ({
    page,
  }) => {
    await openSampleInDrawings(page, 1366);

    // 3 columns side-by-side at 1366px
    const sidebarBox = await page.locator('aside[aria-label="ड्रॉइंग शीट"]').boundingBox();
    const canvasBox = await page.locator('canvas[aria-label="Page 1"]').boundingBox();
    const partBox = await page
      .locator('aside[aria-labelledby="selected-part-heading"]')
      .boundingBox();
    expect(sidebarBox).not.toBeNull();
    expect(canvasBox).not.toBeNull();
    expect(partBox).not.toBeNull();
    expect((sidebarBox?.x ?? 9999) < (canvasBox?.x ?? 0)).toBe(true);
    expect((canvasBox?.x ?? 9999) < (partBox?.x ?? 0)).toBe(true);

    // Filter marks on S-02 by state
    await page.getByRole('combobox', { name: 'शीट चुनें' }).selectOption('s-02');
    const s02Canvas = page.locator('canvas[aria-label="Page 1"]');
    await expect(s02Canvas).toBeVisible({ timeout: 10000 });
    await expect
      .poll(async () => (await s02Canvas.boundingBox())?.height ?? 0)
      .toBeGreaterThan(200);
    await expect(page.getByRole('button', { name: /B7 - Beam Design/ }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /S2 - Slab Zone/ }).first()).toBeVisible();
    await page.getByRole('combobox', { name: 'स्थिति' }).selectOption('in-progress');
    await expect(page.getByRole('button', { name: /B7 - Beam Design/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /S2 - Slab Zone/ })).toHaveCount(0);
    await page.getByRole('combobox', { name: 'स्थिति' }).selectOption('remaining');
    await expect(page.getByRole('button', { name: /B7 - Beam Design/ }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /S2 - Slab Zone/ }).first()).toBeVisible();
    await page.getByRole('combobox', { name: 'स्थिति' }).selectOption('all');

    // Keyboard mark selection chip updates Selected Part
    await page.getByRole('button', { name: 'B7 - Beam Design (3.6 m)', exact: true }).click();
    const partPanel = page.locator('aside[aria-labelledby="selected-part-heading"]');
    await expect(
      partPanel.getByRole('heading', { name: 'B7 - Beam Design (3.6 m)' }),
    ).toBeVisible();

    // Drag a new box on desktop -> start a new column member -> complete form -> verify mark exists
    await page.getByRole('button', { name: 'हिस्सा चिह्नित करें' }).click();
    const vp = page.getByLabel(/Drawing viewport/);
    await vp.scrollIntoViewIfNeeded();
    const vpBox = await vp.boundingBox();
    expect(vpBox).not.toBeNull();
    if (vpBox) {
      await page.mouse.move(vpBox.x + 120, vpBox.y + 80);
      await page.mouse.down();
      await page.mouse.move(vpBox.x + 210, vpBox.y + 150, { steps: 6 });
      await page.mouse.up();
    }
    const assignDialog = page.getByRole('dialog', { name: 'चिह्नित हिस्से को नाम दें' });
    await assignDialog.getByRole('button', { name: 'नया हिस्सा जोड़ें' }).click();
    await assignDialog.getByLabel('हिस्से का नाम (जैसे C4, B2)').fill('C4 Corner');
    await assignDialog.locator('select').nth(1).selectOption('columns@0');
    await assignDialog.getByRole('button', { name: 'आगे: कंक्रीट व सरिया विवरण भरें' }).click();

    await expect(page.getByRole('textbox', { name: 'हिस्से का नाम' })).toHaveValue('C4 Corner');
    await page.getByRole('combobox', { name: 'कटिंग-लंबाई विधि' }).selectOption('is2502-method-a');
    await page.getByRole('combobox', { name: 'बेंड फ़ैक्टर k चुनें' }).selectOption('3');
    for (const [label, value] of [
      ['क्लियर कवर (mm)', '40'],
      ['चौड़ाई (mm)', '300'],
      ['गहराई (mm)', '450'],
      ['ऊँचाई (mm)', '3200'],
      ['मुख्य सरियों की संख्या', '8'],
      ['टाइ दूरी (mm)', '150'],
    ]) {
      await page.getByLabel(label, { exact: true }).fill(value);
    }
    await page.getByLabel('कंक्रीट ग्रेड', { exact: true }).selectOption('M25');
    await page.getByLabel('सरिया ग्रेड', { exact: true }).selectOption('Fe 500');
    await page.getByLabel('मुख्य सरिया व्यास (mm)', { exact: true }).selectOption('16');
    await page.getByLabel('टाइ (रिंग) व्यास (mm)', { exact: true }).selectOption('8');
    await page.getByLabel('टाइ हुक कोण (डिग्री)', { exact: true }).selectOption('135');
    await page.getByLabel(/मैंने ड्रॉइंग से सभी इनपुट/).check();
    await page.getByRole('button', { name: 'गणना करें और नया संस्करण सेव करें' }).click();
    await expect(page.getByText('नया संस्करण गणना के साथ सेव हो गया।')).toBeVisible({
      timeout: 10000,
    });

    // Return to Drawings and verify C4 Corner mark exists on S-02
    await page.getByRole('tab', { name: 'ड्रॉइंग', exact: true }).click();
    await page.getByRole('combobox', { name: 'शीट चुनें' }).selectOption('s-02');
    await expect(page.getByRole('button', { name: /C4 Corner/ }).first()).toBeVisible();
    await page
      .getByRole('button', { name: /C4 Corner/ })
      .first()
      .click();

    // Verify Edit button opens preloaded member and View BBS jumps to BBS
    await partPanel.getByRole('button', { name: 'बदलें' }).click();
    await expect(page.getByText(/हिस्सा बदलें: C4 Corner/)).toBeVisible();
    await page.getByRole('tab', { name: 'ड्रॉइंग', exact: true }).click();
    await page.getByRole('combobox', { name: 'शीट चुनें' }).selectOption('s-02');
    await page
      .getByRole('button', { name: /C4 Corner/ })
      .first()
      .click();

    await partPanel.getByRole('button', { name: 'सरिये की सूची देखें' }).click();
    await expect(page.getByRole('heading', { name: 'सरिये की सूची और मात्रा (BBS)' })).toBeVisible();
    await page.getByRole('tab', { name: 'ड्रॉइंग', exact: true }).click();
    await expectAccessible(page, 1366);

    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    });
    await expectAccessible(page, 1366);
  });
});
