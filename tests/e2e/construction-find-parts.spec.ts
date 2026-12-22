import { expect, type Page, test } from '@playwright/test';

const HOUSE = 'docs/construction-planner/test-house';

async function openEngineerDrawings(page: Page, file: string) {
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: /इंजीनियर के रूप में खोलें/ }).click();
  await page.getByRole('button', { name: 'ड्रॉइंग जोड़ें' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type="file"]').setInputFiles(`${HOUSE}/${file}`);
  await dialog
    .getByRole('button', { name: /Attach Sheet|शीट जोड़ें|जोड़ें/ })
    .last()
    .click();
  await expect(dialog).toBeHidden();
  await page
    .getByRole('tab', { name: 'ड्रॉइंग' })
    .or(page.getByRole('button', { name: 'ड्रॉइंग', exact: true }))
    .first()
    .click();
}

test('finds all beams and slabs in a CAD PDF and keeps dated work on the drawing', async ({
  page,
}) => {
  await openEngineerDrawings(page, 'S-02.pdf');
  await page.getByRole('button', { name: 'हिस्से ढूँढें' }).click();
  await expect(page.getByText(/मिले हिस्से.*16/)).toBeVisible();

  await page.getByRole('button', { name: /सभी स्वीकारें: बीम \(12\)/ }).click();
  await expect(page.getByText(/पहले ऊपर से मंज़िल चुनें/)).toBeVisible();
  await page.getByLabel('यह ड्रॉइंग किस मंज़िल की है?').selectOption('0');
  await page.getByRole('button', { name: /सभी स्वीकारें: बीम \(12\)/ }).click();
  await page.getByRole('button', { name: /सभी स्वीकारें: छत \(4\)/ }).click();

  const parts = page.getByRole('region', { name: 'इस ड्रॉइंग के हिस्से' });
  await expect(parts).toContainText('बाकी 16');
  await page.getByRole('button', { name: 'B1: बाकी' }).first().click();
  await parts.getByLabel('नोट').fill('कवर ब्लॉक लगे');
  await parts.getByRole('button', { name: /दर्ज करें/ }).click();
  await expect(parts).toContainText('चालू 1');
  await expect(parts).toContainText('कवर ब्लॉक लगे');

  await page.reload();
  await page
    .getByRole('tab', { name: 'ड्रॉइंग' })
    .or(page.getByRole('button', { name: 'ड्रॉइंग', exact: true }))
    .first()
    .click();
  await expect(page.getByRole('button', { name: 'B1: चालू' })).toHaveCount(1);
});

test('accepts both floors from one search and offers both to place', async ({ page }) => {
  await openEngineerDrawings(page, 'S-01.pdf');
  await page.getByRole('button', { name: 'हिस्से ढूँढें' }).click();
  await page.getByLabel('यह ड्रॉइंग किस मंज़िल की है?').selectOption('0');
  await page
    .getByRole('group', { name: 'इसी शीट की अतिरिक्त मंज़िलें' })
    .getByRole('checkbox')
    .first()
    .check();
  await page.getByRole('button', { name: /सभी स्वीकारें: .*9 × 2/ }).click();
  await page.locator('summary').filter({ hasText: '3D में रखें' }).click();
  await page.getByRole('button', { name: 'ग्रिड पढ़ें' }).click();
  const levels = page.getByRole('group', { name: 'इस शीट से इन मंज़िलों पर रखें' });
  await expect(levels.getByRole('checkbox')).toHaveCount(2);
  await levels.getByRole('checkbox').last().check();
  await page.getByLabel('सामान्य मंज़िल की ऊँचाई').fill('3000');
  await expect(page.getByLabel('प्लिंथ से बीम के ऊपर तक').last()).toHaveValue('6000');
});
