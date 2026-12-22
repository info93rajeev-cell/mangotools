import { expect, test } from '@playwright/test';

test('project setup shows editable details only after creating a project', async ({ page }) => {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.locator('[data-planner-root] fieldset:disabled')).toHaveCount(0);
  await expect(page.getByText('All changes saved', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const create = page.getByRole('button', { name: 'New project', exact: true });
  await expect(create).toBeVisible();
  await create.click();
  await expect(page.getByRole('textbox', { name: 'Project name', exact: true })).toBeEditable();
  await expect(page.getByText('All changes saved', { exact: true })).toBeVisible();
});
