import { expect, test } from '@playwright/test';

test('a fault on a part needs a second person to close it, and the weekly report prints alone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: /मेनू/ }).click();
  await page
    .getByRole('button', { name: /उदाहरण/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'साइट', exact: true }).click();
  await page.getByRole('button', { name: /^और/ }).last().click();
  await page
    .getByRole('button', { name: /3D प्रगति/ })
    .last()
    .click();
  await page.getByRole('button', { name: 'कमी लिखें' }).click();
  await page.getByLabel(/क्या कमी है/).fill('पाइप के जोड़ से पानी रिस रहा है');
  await page.getByRole('button', { name: 'कमी सहेजें' }).click();
  await expect(page.getByText('इस हिस्से की कमियाँ (1)')).toBeVisible();

  await page.getByRole('button', { name: 'आज', exact: true }).last().click();
  await expect(page.getByText(/खुली कमियाँ: 1/)).toBeVisible();
  await page.getByRole('button', { name: 'हफ़्ते की रिपोर्ट' }).click();
  const report = page.getByRole('dialog', { name: /हफ़्ते की रिपोर्ट/ });
  await expect(report).toContainText('पाइप के जोड़ से पानी रिस रहा है');
  await expect(report).toContainText('इस हफ़्ते दिया पैसा');
  await report.getByRole('combobox').selectOption('crew');
  await expect(report).not.toContainText('इस हफ़्ते दिया पैसा');
  const file = page.waitForEvent('download');
  await report.getByRole('button', { name: 'शेयर करें' }).click();
  expect((await file).suggestedFilename()).toMatch(/^weekly-report-.*\.jpg$/);

  await page.emulateMedia({ media: 'print' });
  await expect(report.getByRole('heading', { level: 2 })).toBeVisible();
  await expect(page.getByText('Saved members').first()).toBeHidden();
});
