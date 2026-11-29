import { expect, test } from '@playwright/test';
import { control, openEvidence } from '../support/amazon-evidence.ts';
import { primaryResult } from '../support/tool-page.ts';

test('Amazon referral evidence: a seller-entered percentage calculates the referral fee', async ({
  page,
}) => {
  const d = await openEvidence(page);
  await expect(primaryResult(page)).toHaveText('₹291.19');

  // Default is a ₹ amount: the referral fee is an editable input with default ₹120
  const refFee = control(page, 'referralFee');
  await expect(refFee).toHaveValue('120');
  await expect(refFee).not.toHaveAttribute('readonly', '');

  // No built-in category rates: the seller types their own percentage
  await expect(page.locator('#amz-category option')).toHaveCount(2);
  await d.set('category', 'percent');
  await d.set('referralRatePercent', '8.5');
  await expect(refFee).toHaveValue('₹127.50'); // 8.5% of 1500
  await expect(refFee).toHaveAttribute('readonly', '');
  await d.set('referralRatePercent', '13');
  await expect(refFee).toHaveValue('₹195.00'); // 13% of 1500

  // Back to a ₹ amount: the seller can type any value
  await d.set('category', 'amount');
  await expect(refFee).not.toHaveAttribute('readonly', '');
  await refFee.fill('150');
  await expect(primaryResult(page)).not.toHaveText('…');

  d.audit();
});

test('Amazon fulfilment evidence: mode tabs and scenario comparison', async ({ page }) => {
  const d = await openEvidence(page);
  await expect(primaryResult(page)).toHaveText('₹291.19');

  // Initial mode is FBA
  const fbaTab = page.getByRole('tab', { name: 'FBA' });
  await expect(fbaTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-fulfilment-hint]')).toContainText('FBA');

  // Switch to Easy Ship
  const easyShipTab = page.getByRole('tab', { name: 'Easy Ship' });
  await easyShipTab.click();
  await expect(easyShipTab).toHaveAttribute('aria-selected', 'true');
  await expect(fbaTab).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator('[data-fulfilment-hint]')).toContainText('Easy Ship');

  // Switch to Self Ship
  const selfShipTab = page.getByRole('tab', { name: 'Self Ship' });
  await selfShipTab.click();
  await expect(selfShipTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-fulfilment-hint]')).toContainText('Self Ship');

  // Scenario comparison table reflects selected mode
  const scenarioTable = page.getByRole('table', { name: 'Scenario Comparison Table' });
  await expect(scenarioTable).toBeVisible();
  await expect(scenarioTable).toContainText('Self Ship · your fees');

  // Comparison tab shows guidance
  await page
    .locator('[aria-label="Comparison Tabs"]')
    .getByRole('tab', { name: 'Compare' })
    .click();
  await expect(page.getByText('Fees differ by mode. To compare')).toBeVisible();

  d.audit();
});

test('Amazon tax evidence: GST rates and ITC registration conditional display', async ({
  page,
}) => {
  const d = await openEvidence(page);
  await expect(primaryResult(page)).toHaveText('₹291.19');

  // Default is 18% GST: ITC checkbox visible
  const itc = control(page, 'claimFeeGstCredit');
  await expect(itc).toBeVisible();

  // Change GST to 0% (unregistered): ITC checkbox hidden
  await d.set('productGstRatePercent', '0');
  await expect(itc).toHaveCount(0);

  // Statement table does not show GST deduction inside selling price
  const statement = page.getByRole('table', { name: 'Statement Table' });
  await expect(statement).not.toContainText('GST inside the price');

  // Change GST to 5%: ITC checkbox reappears
  await d.set('productGstRatePercent', '5');
  await expect(control(page, 'claimFeeGstCredit')).toBeVisible();
  await expect(statement).toContainText('GST inside the price');

  d.audit();
});
