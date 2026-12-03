import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function confirmMember(page: Page) {
  await page.getByRole('checkbox', { name: /I checked all member inputs/ }).check();
}
async function newProject(page: Page) {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'New project', exact: true }).click();
  await expect(
    page.getByRole('combobox', { name: 'Open saved project', exact: true }),
  ).not.toHaveValue('');
  await page.getByLabel('Project name', { exact: true }).fill('Construction acceptance');
  await page.getByRole('textbox', { name: 'Location', exact: true }).fill('Acceptance site');
  await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
}
test('a stale second tab cannot replace a committed drawing or its metadata', async ({ page }) => {
  await newProject(page);
  await attachPdf(page);
  const other = await page.context().newPage();
  await other.goto('/construction-project-planner');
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
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const backupDialog = page.getByRole('dialog', { name: 'Export / Import', exact: true });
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
  await page.getByRole('tab', { name: 'Drawings & Scope', exact: true }).click();
  await page.getByRole('button', { name: 'Reattach selected drawing file', exact: true }).click();
  return page.getByRole('dialog', { name: 'Upload Drawings', exact: true });
}
async function attachPdf(page: Page) {
  await page.getByRole('button', { name: 'Upload Drawings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Upload Drawings', exact: true });
  await expect(dialog.getByRole('button', { name: 'Attach Sheet', exact: true })).toBeDisabled();
  await dialog.getByRole('textbox', { name: 'Sheet Number', exact: true }).fill('S-ACCEPT');
  await dialog.getByLabel('Sheet Title', { exact: true }).fill('Acceptance drawing');
  await dialog
    .getByLabel('Select PDF or Image file (maximum 15 MB)', { exact: true })
    .setInputFiles('apps/web/public/sample-structural-drawing.pdf');
  await dialog.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
  await expect(dialog).toBeHidden();
}
for (const scheme of ['light', 'dark'] as const) {
  test.describe(`construction acceptance: ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test('construction project and real PDF survive reload, view and backup-copy restoration', async ({
      page,
    }) => {
      await newProject(page);
      await attachPdf(page);
      await page.reload();
      await expect(page.getByRole('textbox', { name: 'Project name', exact: true })).toHaveValue(
        'Construction acceptance',
      );
      await expect(page.getByRole('textbox', { name: 'Location', exact: true })).toHaveValue(
        'Acceptance site',
      );
      await page.getByRole('tab', { name: 'Drawings & Scope', exact: true }).click();
      const canvas = page.locator('canvas[aria-label="Page 1"]');
      await expect(canvas).toBeVisible();
      await expect
        .poll(async () => Number(await canvas.getAttribute('width')) || 0)
        .toBeGreaterThan(800);
      await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
      await accessiblePlanner(page);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await page.getByRole('button', { name: 'Share', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Export / Import', exact: true });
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
      await dialog.getByRole('button', { name: 'Import as Copy', exact: true }).click();
      await expect(dialog).toBeHidden();
      await page.getByRole('tab', { name: 'Project Setup', exact: true }).click();
      await expect(page.getByRole('textbox', { name: 'Project name', exact: true })).toHaveValue(
        'Construction acceptance (Copy)',
      );
      await page.reload();
      await expect(page.getByRole('textbox', { name: 'Project name', exact: true })).toHaveValue(
        'Construction acceptance (Copy)',
      );
    });
    test('confirmed footing calculation saves a durable immutable revision', async ({ page }) => {
      await newProject(page);
      await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
      await accessiblePlanner(page);
      await page.getByLabel('Member label', { exact: true }).fill('F-acceptance');
      await page
        .getByRole('combobox', { name: 'Cutting-length method', exact: true })
        .selectOption('is2502-method-a');
      await page
        .getByRole('combobox', { name: 'Explicit bend factor k', exact: true })
        .selectOption('3');
      const grade = page.getByRole('combobox', { name: 'Concrete grade', exact: true });
      await expect(grade).toHaveCount(1);
      await expect(grade.locator('option[value="banana"]')).toHaveCount(0);
      await expect(
        page
          .getByRole('combobox', { name: 'Bottom mesh X diameter (mm)', exact: true })
          .locator('option[value="13"]'),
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
      await expect(
        page
          .getByText(
            'Spacing exceeds the member dimension after twice the cover. Verify the drawing.',
          )
          .first(),
      ).toBeVisible();
      await page.getByLabel('Length (mm)', { exact: true }).fill('2000');
      await page.getByLabel('Width (mm)', { exact: true }).fill('1500');
      await page.getByLabel('Bottom mesh X spacing (mm)', { exact: true }).fill('150');
      const calculate = page.getByRole('button', {
        name: 'Calculate and save new revision',
        exact: true,
      });
      await expect(calculate).toBeDisabled();
      await confirmMember(page);
      await calculate.click();
      await expect(
        page.getByRole('status').filter({ hasText: 'Calculation saved as a new revision.' }),
      ).toBeVisible();
      await expect(page.locator('dd [data-value="1.2"]:visible')).toBeVisible();
      await page.reload();
      await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
      await expect(
        page.getByRole('button', { name: 'Edit F-acceptance', exact: true }),
      ).toBeVisible();
      await expect(page.locator('dd [data-value="1.2"]:visible')).toBeVisible();
      await checkSavedReport(page);
    });
    async function checkSavedReport(page: Page) {
      await page.getByRole('tab', { name: 'BBS & Quantities', exact: true }).click();
      await expect(page.getByRole('cell', { name: 'F-acceptance', exact: true })).toHaveCount(2);
      expect(
        await page
          .getByRole('region', { name: 'BBS & Quantities', exact: true })
          .first()
          .innerText(),
      ).not.toMatch(/\d\.\d{4,}/);
      await accessiblePlanner(page);
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download BBS CSV', exact: true }).click();
      const path = await (await download).path();
      if (!path) throw new Error('BBS did not download');
      const csv = await readFile(path, 'utf8');
      expect(csv).toContain('F-acceptance');
      expect(csv).toContain('Cutting length (mm)');
      await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
      await page.getByRole('button', { name: 'Edit F-acceptance', exact: true }).click();
      await page.getByLabel('Identical member count', { exact: true }).fill('2');
      await confirmMember(page);
      await page
        .getByRole('button', { name: 'Calculate and save new revision', exact: true })
        .click();
      await expect(page.locator('dd [data-value="2.4"]:visible')).toBeVisible();
      await page.getByRole('tab', { name: 'Revisions & Reports', exact: true }).click();
      await expect(
        page.getByRole('heading', { name: 'Changed members (1)', exact: true }),
      ).toBeVisible();
      await accessiblePlanner(page);
      await page.getByRole('tab', { name: 'BBS & Quantities', exact: true }).click();
      await page.getByRole('combobox', { name: 'Revision', exact: true }).selectOption('2');
      await expect(page.locator('dd [data-value="1.2"]:visible')).toBeVisible();
    }
    async function accessiblePlanner(page: Page) {
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        result.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    }
    test('setup selection opens the requested member type on a narrow screen', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await newProject(page);
      await page.getByRole('button', { name: '3D isometric column Columns', exact: true }).click();
      await expect(page.getByRole('combobox', { name: 'Member type', exact: true })).toHaveValue(
        'column',
      );
      await accessiblePlanner(page);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      ).toBe(true);
    });
    test('project setup waits for an opened project before accepting edits', async ({ page }) => {
      await page.goto('/construction-project-planner');
      const name = page.getByRole('textbox', { name: 'Project name', exact: true });
      await expect(name).toBeDisabled();
      await page.getByRole('button', { name: 'New project', exact: true }).click();
      await expect(name).toBeEnabled();
      await name.fill('Immediate edit persists');
      await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
      await page.reload();
      await expect(name).toHaveValue('Immediate edit persists');
    });
    test('metadata-only backup can recover its missing file without duplicate sheets', async ({
      page,
    }) => {
      await newProject(page);
      await attachPdf(page);
      await page.getByRole('button', { name: 'Share', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Export / Import', exact: true });
      await dialog.getByRole('checkbox').uncheck();
      const download = page.waitForEvent('download');
      await dialog.getByRole('button', { name: 'Export Project (.json)', exact: true }).click();
      const path = await (await download).path();
      if (!path) throw new Error('Metadata backup did not download');
      await dialog.locator('input[type="file"]').setInputFiles(path);
      await dialog.getByRole('button', { name: 'Import as Copy', exact: true }).click();
      await expect(dialog).toBeHidden();
      await page.getByRole('tab', { name: 'Drawings & Scope', exact: true }).click();
      await expect(page.getByRole('alert')).toContainText('its file is missing');
      await page
        .getByRole('button', { name: 'Reattach selected drawing file', exact: true })
        .click();
      const upload = page.getByRole('dialog', { name: 'Upload Drawings', exact: true });
      await expect(upload.getByRole('textbox', { name: 'Sheet Number', exact: true })).toHaveValue(
        'S-ACCEPT',
      );
      await upload
        .getByLabel('Select PDF or Image file (maximum 15 MB)', { exact: true })
        .setInputFiles('apps/web/public/sample-structural-drawing.pdf');
      await upload.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
      await expect(upload).toBeHidden();
      await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible();
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(
        page.getByRole('combobox', { name: 'Drawing sheet', exact: true }).locator('option'),
      ).toHaveCount(1);
    });
    test('member inputs remain while consulting the drawing tab', async ({ page }) => {
      await newProject(page);
      await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
      await page.getByRole('textbox', { name: 'Member label', exact: true }).fill('Unsaved F1');
      await page.getByRole('spinbutton', { name: 'Length (mm)', exact: true }).fill('2350');
      await page.getByRole('tab', { name: 'Drawings & Scope', exact: true }).click();
      await page.getByRole('tab', { name: 'Concrete & Rebar', exact: true }).click();
      await expect(page.getByRole('textbox', { name: 'Member label', exact: true })).toHaveValue(
        'Unsaved F1',
      );
      await expect(page.getByRole('spinbutton', { name: 'Length (mm)', exact: true })).toHaveValue(
        '2350',
      );
    });
  });
}
