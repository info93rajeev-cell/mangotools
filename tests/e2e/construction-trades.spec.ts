import { expect, type Page, test } from '@playwright/test';

async function newHouse(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: /घर मालिक/ }).click();
  await page.getByRole('textbox', { name: /प्रोजेक्ट का नाम/ }).fill('बिना नक्शे का घर');
  const next = page.getByRole('button', { name: 'आगे बढ़ें' });
  await next.click();
  await page.locator('#cp-wizard-area').fill('30x40');
  await next.click();
  await page.getByRole('button', { name: /G \(सिर्फ़ भूतल\)/ }).click();
  await next.click();
  await page.locator('#cp-wizard-start-date').fill('2026-06-01');
  await next.click();
  await page.locator('#cp-wizard-budget').fill('10,00,000');
  await next.click();
  await page.getByRole('button', { name: 'बिना ड्रॉइंग योजना बनाएँ' }).click();
}

test('a house without a drawing: rooms typed in, a leak saved as a fault, and a plumber’s slip', async ({
  page,
}) => {
  await newHouse(page);
  await page.getByRole('button', { name: /^और/ }).last().click();
  await page
    .getByRole('button', { name: /3D प्रगति/ })
    .last()
    .click();
  await page.getByLabel('कमरे का नाम').fill('बाथरूम 1');
  await page.getByRole('button', { name: 'कमरा जोड़ें' }).click();
  const work = page.locator('[data-room-work]');
  await work.getByLabel('मल पाइप (soil)').check();
  await expect(work.locator('[data-room-warning="noVent"]')).toBeVisible();
  await work.getByRole('button', { name: '+ गीज़र' }).click();
  await work.getByLabel('तार का साइज़').selectOption('1.5 mm²');
  await work.getByLabel('ब्रेकर').selectOption('32 A');
  await expect(work.locator('[data-room-warning="breakerBig"]')).toBeVisible();
  await work.getByRole('button', { name: 'कमरे का काम सहेजें' }).click();

  await page.getByRole('button', { name: /बाथरूम 1: मल पाइप/ }).click();
  await page.getByRole('button', { name: 'दर्ज करें: पाइप', exact: true }).click();
  const test = page.getByRole('button', { name: 'दर्ज करें: पानी भरकर लीकेज जाँच' });
  await test.click();
  await expect(page.getByText('पहले जाँच का नतीजा चुनें।')).toBeVisible();
  await page
    .locator('[data-test-answer="passed"]')
    .getByRole('button', { name: 'हाँ', exact: true })
    .click();
  await page.getByLabel(/किसने जाँचा/).fill('मोहन');
  await test.click();
  await expect(page.getByText('इस हिस्से की कमियाँ (1)')).toBeVisible();
  await expect(test).toBeVisible();

  await page.getByRole('button', { name: 'काम की पर्ची', exact: true }).click();
  const slip = page.getByRole('dialog', { name: 'काम की पर्ची' });
  await expect(slip.getByRole('button', { name: 'शेयर करें' })).toBeDisabled();
  await slip.getByRole('button', { name: 'पानी', exact: true }).click();
  await expect(slip.getByRole('button', { name: 'शेयर करें' })).toBeEnabled();
  await expect(slip.getByRole('table')).toContainText('पाइप: 110 mm');
  await expect(slip.getByRole('table')).not.toContainText('गीज़र');
  await slip.getByRole('button', { name: 'बंद करें', exact: true }).click();

  await page.reload();
  await page.getByRole('button', { name: 'काम', exact: true }).last().click();
  await page.locator('[data-phase="finishing"]').click();
  await expect(page.locator('[data-stage-id="wiring@0"]')).toBeVisible();
});
