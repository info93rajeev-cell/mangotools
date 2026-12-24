import { expect, type Page, test } from '@playwright/test';

async function newHouse(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: /घर मालिक/ }).click();
  await page.getByRole('textbox', { name: /प्रोजेक्ट का नाम/ }).fill('समीक्षा घर');
  const next = page.getByRole('button', { name: 'आगे बढ़ें' });
  await next.click();
  await page.locator('#cp-wizard-area').fill('30x40');
  await expect(page.getByText(/1200 sq ft/)).toBeVisible();
  await next.click();
  await page.getByRole('button', { name: /G \(सिर्फ़ भूतल\)/ }).click();
  await next.click();
  await page.locator('#cp-wizard-start-date').fill('2026-12-01');
  await next.click();
  await page.locator('#cp-wizard-budget').fill('10,00,000');
  await next.click();
  await page.getByRole('button', { name: 'बिना ड्रॉइंग योजना बनाएँ' }).click();
  await expect(page.locator('[data-today-step="start"]')).toHaveAttribute('data-state', 'next');
}

test('expense survives a tab change, saving clears it and Back closes only the form', async ({
  page,
}) => {
  await newHouse(page);
  const tab = (name: string) => page.getByRole('button', { name, exact: true }).last().click();
  await tab('पैसा');
  const other = page.locator('[data-payee="other"]');
  await other.click();
  await page.locator('#cp-exp-cat').selectOption('other');
  const description = page.locator('#cp-exp-desc');
  await description.fill('ट्रक भाड़ा');
  await tab('आज');
  await tab('पैसा');
  await expect(description).toHaveValue('ट्रक भाड़ा');
  await expect(page.locator('[data-draft-back]')).toBeVisible();
  await page.locator('#cp-exp-amount').fill('300.01');
  await page.locator('[data-paid-mode="full"]').click();
  await tab('खर्च सहेजें');
  await expect(description).toBeHidden();
  await other.click();
  await expect(description).toHaveValue('');
  await page.goBack();
  await expect(description).toBeHidden();
  await expect(other).toBeVisible();
  await tab('आज');
  const step = page.locator('[data-today-step="money"]');
  await expect(step).toHaveAttribute('data-state', 'done');
  await expect(step).toContainText('₹300.01');
});
