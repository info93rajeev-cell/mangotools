import { expect, test } from '@playwright/test';

const PLAN = 'docs/construction-planner/dxf-sample/plan-1365.dxf';

test('a DXF floor plan becomes a 3D floor on a phone, and the page scrolls over the drawing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/construction-project-planner');
  await page
    .getByRole('button', { name: /इंजीनियर/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'ड्रॉइंग', exact: true }).last().click();
  await page
    .getByRole('button', { name: /ड्रॉइंग जोड़ें/ })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type=file]').setInputFiles(PLAN);
  await dialog.getByLabel('शीट नंबर').fill('A-01');
  await dialog.getByLabel(/संशोधन/).fill('R0');
  await dialog.getByRole('button', { name: 'शीट जोड़ें' }).click();

  const panel = page.getByRole('region', { name: /DXF/ });
  const values: [string, string][] = [
    ['बायाँ X', '0'],
    ['नीचे Y', '0'],
    ['दायाँ X', '35'],
    ['ऊपर Y', '39'],
    ['ड्रॉइंग में लंबाई', '35'],
    ['सही लंबाई (मिमी)', '10668'],
    ['दीवार की ऊँचाई', '3048'],
    ['दरवाज़े की ऊँचाई', '2134'],
    ['खिड़की का निचला स्तर', '914'],
    ['खिड़की का ऊपरी स्तर', '2134'],
  ];
  for (const [name, value] of values) await panel.getByLabel(name, { exact: true }).fill(value);
  const drawing = panel.getByRole('img');
  await expect(drawing).toHaveCSS('touch-action', 'pan-x pan-y');
  await panel.getByLabel(/मैंने नक्शे/).check();
  await panel.getByRole('button', { name: 'मंज़िल जाँचें' }).click();
  await expect(panel.getByText(/कमरे 8 · दीवारें 11 · दरवाज़े 6 · खिड़कियाँ 9/)).toBeVisible();
  await expect(panel.getByText('बाहर से आने का दरवाज़ा कहाँ है?')).toBeVisible();
  await panel.getByRole('button', { name: /3D में सहेजें/ }).click();
  await expect(panel.getByRole('status')).toContainText('सहेजा गया');
});
