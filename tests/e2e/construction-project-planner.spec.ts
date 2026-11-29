import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

async function newProject(page: Page) {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'New project', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Project name', exact: true })
    .fill('Construction acceptance');
  await page.getByRole('textbox', { name: 'Location', exact: true }).fill('Acceptance site');
  await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible();
}
async function attachPdf(page: Page) {
  await page.getByRole('button', { name: 'Upload Drawings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Upload Drawings', exact: true });
  await expect(dialog.getByRole('button', { name: 'Attach Sheet', exact: true })).toBeDisabled();
  await dialog.getByRole('textbox', { name: 'Sheet Number', exact: true }).fill('S-ACCEPT');
  await dialog
    .getByRole('textbox', { name: 'Sheet Title', exact: true })
    .fill('Acceptance drawing');
  await dialog
    .getByLabel('Select PDF or Image file (maximum 15 MB)', { exact: true })
    .setInputFiles('apps/web/public/sample-structural-drawing.pdf');
  await dialog.getByRole('button', { name: 'Attach Sheet', exact: true }).click();
  await expect(dialog).toBeHidden();
}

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
