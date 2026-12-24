import { expect, type Page, test } from '@playwright/test';

/** The first screen offers the sample, which opens in the owner's view. */
async function sampleHouse(page: Page) {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: 'पहले उदाहरण घर देखें' }).click();
  await expect(page.locator('[data-sample-banner]')).toBeVisible();
}
const tab = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).last();

test('back closes the window, then the tab, and a half-written fault survives', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sampleHouse(page);
  await page.getByRole('button', { name: 'कमी लिखें' }).click();
  await page.getByLabel('क्या कमी है?').fill('नल टपक रहा है');
  await tab(page, 'काम').click();
  await page.getByRole('button', { name: 'पर्ची भेजें' }).first().click();
  const slip = page.getByRole('dialog', { name: /काम की पर्ची/ });
  await expect(slip.locator('[data-slip-preview]')).toContainText('कॉलम');
  await expect(slip).not.toContainText('₹');
  await page.goBack();
  await expect(slip).toHaveCount(0);
  await expect(page.locator('#stages-overview-heading')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#today-heading')).toBeVisible();
  await expect(page.getByLabel('क्या कमी है?')).toHaveValue('नल टपक रहा है');
  await expect(page.locator('[data-draft-back]')).toBeVisible();
  await page.getByRole('button', { name: 'प्लंबर' }).click();
  await page.getByRole('button', { name: 'कमी सहेजें' }).click();
  await expect(page.getByLabel(/किसका काम: नल टपक/)).toHaveValue('plumber');
});

test('a low cube result is red in the stage and on Today until the engineer answers', async ({
  page,
}) => {
  await sampleHouse(page);
  await page.getByRole('tab', { name: 'काम', exact: true }).click();
  await page.locator('[data-phase="foundation"]').click();
  const footing = page.locator('[data-stage-id="footing"]');
  await footing.locator('button').first().click();
  await footing.getByLabel('28 दिन (N/mm²)').fill('9');
  await expect(footing.locator('[data-cube-low="open"]')).toContainText('22');
  await page.getByRole('tab', { name: 'आज', exact: true }).click();
  await expect(page.locator('[data-cube-alert]')).toContainText('9 N/mm²');
  await page.getByRole('tab', { name: 'काम', exact: true }).click();
  const columns = page.locator('[data-stage-id="columns@1"]');
  for (const check of await columns.getByRole('checkbox').all()) await check.check();
  await columns.getByLabel('साइट इंजीनियर का नाम').fill('अ. वर्मा');
  await columns.getByRole('button', { name: 'काम पूरा करें' }).click();
  await columns.getByRole('button', { name: 'पहले यह काम खोलें' }).click();
  await footing.locator('summary', { hasText: 'इंजीनियर की सलाह लिखें' }).click();
  await footing.locator('#cube-by-footing').fill('अ. वर्मा');
  await footing.locator('#cube-why-footing').fill('कोर टेस्ट पास हुआ');
  await footing.getByRole('button', { name: 'सहेजें', exact: true }).click();
  await expect(footing.locator('[data-cube-low="answered"]')).toBeVisible();
  await page.getByRole('tab', { name: 'आज', exact: true }).click();
  await expect(page.locator('[data-cube-alert]')).toHaveCount(0);
});

test('setup takes "30 लाख", asks about a tiny house, and the project can be deleted', async ({
  page,
}) => {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: /घर मालिक/ }).click();
  await page.locator('#cp-wizard-name').fill('राम नगर घर');
  await page.locator('#cp-wizard-name').press('Enter');
  await page.locator('#cp-wizard-area').fill('10');
  await page.locator('#cp-wizard-area').press('Enter');
  await expect(page.getByRole('alert')).toContainText('बहुत कम');
  await page.locator('#cp-wizard-area').fill('30x40');
  for (let i = 0; i < 3; i += 1)
    await page.getByRole('button', { name: 'आगे बढ़ें', exact: true }).click();
  await page.locator('#cp-wizard-budget').fill('30 लाख');
  await expect(page.getByText('30 लाख रुपये')).toBeVisible();
  await page.getByRole('button', { name: 'आगे बढ़ें', exact: true }).click();
  await page.getByRole('button', { name: 'बिना ड्रॉइंग योजना बनाएँ' }).click();
  await expect(page.locator('#today-heading')).toBeVisible();
  await page.getByRole('button', { name: 'मेनू' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#planner-actions-menu')).toHaveCount(0);
  await page.getByRole('button', { name: 'मेनू' }).click();
  await page.getByRole('button', { name: 'प्रोजेक्ट हटाएँ' }).click();
  await expect(page.getByRole('dialog')).toContainText('राम नगर घर');
  await page.getByRole('button', { name: 'हाँ, हटाएँ' }).click();
  await expect(page.getByRole('button', { name: 'पहले उदाहरण घर देखें' })).toBeVisible();
});
