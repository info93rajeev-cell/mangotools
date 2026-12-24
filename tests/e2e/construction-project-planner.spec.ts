import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const named = (page: Page, role: Parameters<Page['getByRole']>[0], name: string) =>
  page.getByRole(role, { name, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function openMenuAction(page: Page, name: string) {
  await button(page, 'Menu').click();
  await button(page, name).click();
}
async function ensureEnglish(page: Page) {
  const enBtn = button(page, 'English');
  // The switch appears after the page becomes interactive, so wait for either language.
  await expect(enBtn.or(button(page, 'हिंदी')).first()).toBeVisible();
  if (await enBtn.isVisible()) await enBtn.click();
}
async function confirmMember(page: Page) {
  await page.getByRole('checkbox', { name: /I checked all member inputs/ }).check();
}
async function newProject(page: Page) {
  await page.goto('/construction-project-planner');
  await ensureEnglish(page);
  await openMenuAction(page, 'New project');
  await button(page, 'Menu').click();
  await expect(named(page, 'combobox', 'Switch project')).not.toHaveValue('');
  await button(page, 'Menu').click();
  await page.getByLabel('Project name', { exact: true }).fill('Construction acceptance');
  await named(page, 'textbox', 'Location').fill('Acceptance site');
  await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
}
test('a stale second tab cannot replace a committed drawing or its metadata', async ({ page }) => {
  await newProject(page);
  await attachPdf(page);
  const other = await page.context().newPage();
  await other.goto('/construction-project-planner');
  await ensureEnglish(other);
  await expect(other.getByRole('textbox', { name: 'Project name', exact: true })).toHaveValue(
    'Construction acceptance',
  );
  const staleDialog = await replacementDialog(other);
  const original = await readFile('apps/web/public/sample-structural-drawing.pdf');
  const committed = Buffer.concat([original, Buffer.from('\n% committed replacement\n')]);
  const currentDialog = await replacementDialog(page);
  await currentDialog
    .locator('input[type="file"]')
    .setInputFiles({ name: 'committed.pdf', mimeType: 'application/pdf', buffer: committed });
  await currentDialog.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
  await expect(currentDialog).toBeHidden();
  await staleDialog
    .locator('input[type="file"]')
    .setInputFiles({ name: 'stale.pdf', mimeType: 'application/pdf', buffer: original });
  await staleDialog.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
  await expect(staleDialog.getByRole('alert')).toContainText('another tab');
  await openMenuAction(page, 'Backup / Restore');
  const backupDialog = named(page, 'dialog', 'Backup / Restore');
  await backupDialog.getByRole('checkbox').check();
  const download = page.waitForEvent('download');
  await backupDialog.getByRole('button', { name: 'Export Project (.json)', exact: true }).click();
  const path = await (await download).path();
  if (!path) throw new Error('Committed backup did not download');
  const backup = JSON.parse(await readFile(path, 'utf8')) as {
    project: { drawings: { fileName: string; base64Data: string }[] };
  };
  expect(backup.project.drawings[0]?.fileName).toBe('committed.pdf');
  expect(backup.project.drawings[0]?.base64Data).toBe(committed.toString('base64'));
  await other.close();
});
async function replacementDialog(page: Page) {
  await named(page, 'tab', 'Drawings & Scope').click();
  await button(page, 'Reattach selected drawing file').click();
  return named(page, 'dialog', 'Upload Drawings');
}
async function attachPdf(page: Page) {
  await button(page, 'Upload Drawings').click();
  const dialog = named(page, 'dialog', 'Upload Drawings');
  await dialog.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Choose a file first.');
  await dialog.getByRole('textbox', { name: 'Sheet Number', exact: true }).fill('S-ACCEPT');
  await dialog.getByLabel('Sheet Title', { exact: true }).fill('Acceptance drawing');
  await dialog
    .getByLabel('Select a DXF, PDF or image file', { exact: true })
    .setInputFiles('apps/web/public/sample-structural-drawing.pdf');
  await dialog.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
  await expect(dialog).toBeHidden();
}
for (const scheme of ['light', 'dark'] as const) {
  test.describe(`construction acceptance: ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test('project PDF reload and backup-copy preserve bytes', async ({ page }) => {
      await newProject(page);
      await attachPdf(page);
      // The closed window gives its place in the history back before the page is loaded again.
      await expect
        .poll(() => page.evaluate(() => (history.state as { cpBack?: number })?.cpBack ?? 0))
        .toBe(0);
      await page.reload();
      await expect(named(page, 'textbox', 'Project name')).toHaveValue('Construction acceptance');
      await expect(named(page, 'textbox', 'Location')).toHaveValue('Acceptance site');
      await named(page, 'tab', 'Drawings & Scope').click();
      const canvas = page.locator('canvas[aria-label="Page 1"]');
      await expect(canvas).toBeVisible();
      await expect
        .poll(async () => Number(await canvas.getAttribute('width')) || 0)
        .toBeGreaterThan(800);
      await button(page, 'Zoom in').click();
      await accessiblePlanner(page);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await openMenuAction(page, 'Backup / Restore');
      const dialog = named(page, 'dialog', 'Backup / Restore');
      await dialog.getByRole('checkbox').check();
      const downloadPromise = page.waitForEvent('download');
      await dialog.getByRole('button', { name: 'Export Project (.json)', exact: true }).click();
      const path = await (await downloadPromise).path();
      if (!path) throw new Error('Backup did not download');
      const backup = JSON.parse(await readFile(path, 'utf8')) as {
        project: { drawings: { base64Data: string }[] };
      };
      expect(backup.project.drawings[0]?.base64Data).toBe(
        (await readFile('apps/web/public/sample-structural-drawing.pdf')).toString('base64'),
      );
      await dialog.locator('input[type="file"]').setInputFiles(path);
      await dialog.getByRole('button', { name: 'Keep both (new copy)', exact: true }).click();
      await expect(dialog).toBeHidden();
      await named(page, 'tab', 'Project Setup').click();
      await expect(named(page, 'textbox', 'Project name')).toHaveValue(
        'Construction acceptance (Copy)',
      );
      await page.reload();
      await expect(named(page, 'textbox', 'Project name')).toHaveValue(
        'Construction acceptance (Copy)',
      );
    });
    test('confirmed footing calculation saves a durable immutable revision', async ({ page }) => {
      await newProject(page);
      await named(page, 'tab', 'Concrete & Rebar').click();
      await accessiblePlanner(page);
      await page.getByLabel('Member label', { exact: true }).fill('F-acceptance');
      await named(page, 'combobox', 'Cutting-length method').selectOption('is2502-method-a');
      await named(page, 'combobox', 'Explicit bend factor k').selectOption('3');
      const grade = named(page, 'combobox', 'Concrete grade');
      await expect(grade.locator('option[value="banana"]')).toHaveCount(0);
      await expect(
        named(page, 'combobox', 'Bottom mesh X diameter (mm)').locator('option[value="13"]'),
      ).toHaveCount(0);
      const inputs = {
        'Identical member count': '1',
        'Concrete grade': 'M20',
        'Steel grade': 'Fe500',
        'Clear cover (mm)': '50',
        'Length (mm)': '2000',
        'Width (mm)': '1500',
        'Depth (mm)': '400',
        'Bottom mesh X diameter (mm)': '12',
        'Bottom mesh X spacing (mm)': '150',
        'Bottom mesh Y diameter (mm)': '12',
        'Bottom mesh Y spacing (mm)': '150',
      };
      for (const [label, value] of Object.entries(inputs)) {
        const choice = page.getByRole('combobox', { name: label, exact: true });
        if (await choice.count()) await choice.selectOption(value);
        else await page.getByLabel(label, { exact: true }).fill(value);
      }
      await page.getByLabel('Length (mm)', { exact: true }).fill('1000');
      await page.getByLabel('Width (mm)', { exact: true }).fill('1000');
      await page.getByLabel('Bottom mesh X spacing (mm)', { exact: true }).fill('5000');
      await expect(page.locator('#bottomMeshXSpacingMm-review')).toContainText('Spacing exceeds');
      await page.getByLabel('Length (mm)', { exact: true }).fill('2000');
      await page.getByLabel('Width (mm)', { exact: true }).fill('1500');
      await page.getByLabel('Bottom mesh X spacing (mm)', { exact: true }).fill('150');
      const calculate = button(page, 'Calculate and save new revision');
      await expect(calculate).toBeDisabled();
      await confirmMember(page);
      await calculate.click();
      await expect(
        page.getByRole('status').filter({ hasText: 'Calculation saved as a new revision.' }),
      ).toBeVisible();
      await expect(page.locator('dd [data-value="1.2"]:visible')).toBeVisible();
      await page.reload();
      await named(page, 'tab', 'Concrete & Rebar').click();
      await expect(button(page, 'Actions for F-acceptance')).toBeVisible();
      await expect(page.locator('dd [data-value="1.2"]:visible')).toBeVisible();
      await checkSavedReport(page);
    });
    async function checkSavedReport(page: Page) {
      await named(page, 'tab', 'BBS & Quantities').click();
      await expect(named(page, 'cell', 'F-acceptance')).toHaveCount(2);
      expect(await named(page, 'region', 'BBS & Quantities').first().innerText()).not.toMatch(
        /\d\.\d{4,}/,
      );
      await accessiblePlanner(page);
      const download = page.waitForEvent('download');
      await button(page, 'Download BBS CSV').click();
      const path = await (await download).path();
      if (!path) throw new Error('BBS did not download');
      const csv = await readFile(path, 'utf8');
      expect(csv).toContain('F-acceptance');
      expect(csv).toContain('Cutting length (mm)');
      await named(page, 'tab', 'Concrete & Rebar').click();
      await button(page, 'Actions for F-acceptance').click();
      await button(page, 'Edit F-acceptance').click();
      await page.getByLabel('Identical member count', { exact: true }).fill('2');
      await confirmMember(page);
      await button(page, 'Calculate and save new revision').click();
      await expect(page.locator('dd [data-value="2.4"]:visible')).toBeVisible();
      await named(page, 'tab', 'Revisions & Reports').click();
      await expect(named(page, 'heading', 'Changed members (1)')).toBeVisible();
      await expect(named(page, 'columnheader', 'Quantity')).toBeVisible();
      await accessiblePlanner(page);
      await named(page, 'tab', 'BBS & Quantities').click();
      await named(page, 'combobox', 'Revision').selectOption('2');
      await expect(page.locator('dd [data-value="1.2"]:visible')).toBeVisible();
    }
    async function accessiblePlanner(page: Page) {
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const serious = result.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(serious).toEqual([]);
    }
    test('setup selection opens the requested member type on a narrow screen', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await newProject(page);
      await button(page, '3D isometric column Columns').click();
      await expect(named(page, 'combobox', 'Member type')).toHaveValue('column');
      await accessiblePlanner(page);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      ).toBe(true);
    });
    test('project setup waits for an opened project before accepting edits', async ({ page }) => {
      await page.goto('/construction-project-planner');
      await ensureEnglish(page);
      const name = named(page, 'textbox', 'Project name');
      await expect(name).toHaveCount(0);
      await openMenuAction(page, 'New project');
      await expect(name).toBeEnabled();
      await name.fill('Immediate edit persists');
      await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
      await page.reload();
      await expect(name).toHaveValue('Immediate edit persists');
    });
    test('metadata backup reattaches without duplicate sheets', async ({ page }) => {
      await newProject(page);
      await attachPdf(page);
      await openMenuAction(page, 'Backup / Restore');
      const dialog = named(page, 'dialog', 'Backup / Restore');
      await dialog.getByRole('checkbox').uncheck();
      const download = page.waitForEvent('download');
      await dialog.getByRole('button', { name: 'Export Project (.json)', exact: true }).click();
      const path = await (await download).path();
      if (!path) throw new Error('Metadata backup did not download');
      await dialog.locator('input[type="file"]').setInputFiles(path);
      await dialog.getByRole('button', { name: 'Keep both (new copy)', exact: true }).click();
      await expect(dialog).toBeHidden();
      await named(page, 'tab', 'Drawings & Scope').click();
      await expect(page.getByRole('alert')).toContainText('its file is missing');
      await button(page, 'Reattach selected drawing file').click();
      const upload = named(page, 'dialog', 'Upload Drawings');
      await expect(upload.getByRole('textbox', { name: 'Sheet Number', exact: true })).toHaveValue(
        'S-ACCEPT',
      );
      await upload
        .getByLabel('Select a DXF, PDF or image file', { exact: true })
        .setInputFiles('apps/web/public/sample-structural-drawing.pdf');
      await upload.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
      await expect(upload).toBeHidden();
      await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible();
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(named(page, 'combobox', 'Drawing sheet').locator('option')).toHaveCount(1);
    });
    test('member inputs remain while consulting the drawing tab', async ({ page }) => {
      await newProject(page);
      await named(page, 'tab', 'Concrete & Rebar').click();
      await named(page, 'textbox', 'Member label').fill('Unsaved F1');
      await named(page, 'spinbutton', 'Length (mm)').fill('2350');
      await named(page, 'tab', 'Drawings & Scope').click();
      await named(page, 'tab', 'Concrete & Rebar').click();
      await expect(named(page, 'textbox', 'Member label')).toHaveValue('Unsaved F1');
      await expect(named(page, 'spinbutton', 'Length (mm)')).toHaveValue('2350');
    });
  });
}
test('backup Escape sample responds within 3s in both profiles', async ({ page, browser }) => {
  test.setTimeout(90000);
  await page.goto('/construction-project-planner');
  await ensureEnglish(page);
  await openMenuAction(page, 'Sample Project');
  await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
  const times = await sampleRecoveryTimes(page);
  const fresh = await browser.newContext();
  try {
    const clean = await fresh.newPage();
    await clean.goto('/construction-project-planner');
    await ensureEnglish(clean);
    times.push(...(await sampleRecoveryTimes(clean)));
  } finally {
    await fresh.close();
  }
  await test.info().attach('response-ms', { body: times.join(',') });
});
async function sampleRecoveryTimes(page: Page) {
  const times: number[] = [];
  for (let attempt = 0; attempt < 5; attempt++) {
    await openMenuAction(page, 'Backup / Restore');
    await expect(named(page, 'dialog', 'Backup / Restore')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    const menu = button(page, 'Menu');
    await menu.click();
    const select = named(page, 'combobox', 'Switch project');
    const previous = (await select.count()) ? await select.inputValue() : '';
    const started = Date.now();
    // There is one sample. A second press opens it again, so a new one needs a reset.
    const again = previous.startsWith('sample-');
    await button(page, again ? 'Reset sample' : 'Sample Project').click();
    await menu.click();
    await expect(named(page, 'combobox', 'Switch project')).not.toHaveValue(previous, {
      timeout: 3000,
    });
    await menu.click();
    await named(page, 'tab', 'Project Setup').click();
    const elapsed = Date.now() - started;
    times.push(elapsed);
    expect(elapsed).toBeLessThan(3000);
    await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
  }
  return times;
}
