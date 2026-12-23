import { expect, type Page, test } from '@playwright/test';

/** The serious faults found by the review team on 23 December 2026, repeated in the real app. */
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

async function addExpense(page: Page, what: string, amount: string, unpaid = false) {
  await page.locator('[data-payee="other"]').click();
  await page.locator('#cp-exp-cat').selectOption('other');
  await page.locator('#cp-exp-desc').fill(what);
  await page.locator('#cp-exp-amount').fill(amount);
  await page.locator(`[data-paid-mode="${unpaid ? 'none' : 'full'}"]`).click();
  await page.getByRole('button', { name: 'खर्च सहेजें' }).click();
  await expect(page.getByRole('status').filter({ hasText: what })).toBeVisible();
  await expect(page.getByText(what, { exact: true }).first()).toBeVisible();
}

const openMoney = (page: Page) => page.getByRole('button', { name: 'पैसा', exact: true }).click();

test('pays a credit bill later, keeps both tabs and leaves the budget alone', async ({
  page,
  context,
}) => {
  await newHouse(page);
  await openMoney(page);
  await addExpense(page, 'ट्रक भाड़ा', '5,000', true);
  await expect(page.locator('[data-due]')).toHaveText('₹5,000');

  const other = await context.newPage();
  await other.setViewportSize({ width: 390, height: 844 });
  await other.goto('/construction-project-planner');
  await openMoney(other);
  await addExpense(other, 'दूसरे टैब का खर्च', '700');

  // This tab has not seen the other one's entry. Its own payment must still be kept.
  await page.getByRole('button', { name: 'बाकी चुकाएँ' }).click();
  await page.getByLabel(/UPI \/ रसीद नंबर/).fill('UTR-77');
  await page.getByRole('button', { name: 'भुगतान सहेजें' }).click();
  await expect(page.locator('[data-due]')).toHaveText('₹0');
  await expect(page.getByText('दूसरे टैब का खर्च', { exact: true }).first()).toBeVisible();
  await page.reload();
  await openMoney(page);
  await expect(page.getByText(/UTR-77/)).toBeVisible();
  await expect(page.getByText('दूसरे टैब का खर्च', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('₹5,700').first()).toBeVisible();

  await page.getByRole('tab', { name: 'अतिरिक्त काम' }).click();
  await page.locator('input[name="change"]').fill('बालकनी');
  await page.locator('input[name="why"]').fill('ज़रूरत');
  await page.locator('input[name="price"]').fill('20,000');
  await page.locator('input[name="extraDays"]').fill('2');
  await page.locator('input[name="askedBy"]').fill('मालिक');
  await page.getByRole('button', { name: 'बदलाव का प्रस्ताव दें' }).click();
  await page.locator('input[name="decidedBy"]').fill('मालिक');
  await page.getByRole('button', { name: 'मंज़ूर करें', exact: true }).click();
  await expect(page.getByRole('button', { name: /बाकी चुकाएँ · ₹20,000/ })).toBeVisible();
  await page.getByRole('tab', { name: 'हिसाब व खर्च' }).click();
  await expect(page.getByText('₹9,94,300')).toBeVisible();
  await expect(page.locator('[data-promised]')).toContainText('₹20,000');
  await expect(page.locator('[data-promised]')).toContainText('₹9,74,300');
  await other.close();
});

test('stops a slab whose steel was not checked, and props on the day of the pour', async ({
  page,
}) => {
  await newHouse(page);
  await page.getByRole('button', { name: 'काम', exact: true }).click();
  await page.locator('[data-phase="structure"]').click();
  const open = async (id: string) => {
    const card = page.locator(`[data-stage-id="${id}"]`);
    if ((await card.getByRole('button', { name: /काम शुरू करें|काम पूरा करें/ }).count()) === 0)
      await card.locator('button').first().click();
    return card;
  };
  const slab = await open('slab-concrete@0');
  await slab.getByRole('button', { name: 'काम शुरू करें', exact: true }).click();
  const stop = page.locator('[data-stage-stop]');
  await expect(stop).toContainText('इंजीनियर की यह जाँच बाकी है');
  await stop.locator('summary').click();
  await stop.locator('#cp-stop-by').fill('x');
  await stop.locator('button', { hasText: 'ज़िम्मेदारी पर' }).click();
  await expect(stop).toContainText('पूरा नाम और साफ़ कारण');
  await stop.locator('#cp-stop-by').fill('अ. वर्मा');
  await stop.locator('#cp-stop-reason').fill('मैंने साइट पर देखा');
  await stop.locator('button', { hasText: 'ज़िम्मेदारी पर' }).click();
  await expect(slab.getByText('इंजीनियर की ज़िम्मेदारी पर आगे बढ़ा')).toBeVisible();

  for (const box of await slab.locator('[data-stage-checks] input').all()) await box.check();
  await slab.locator('#eng-slab-concrete\\@0').fill('अ. वर्मा');
  await slab.getByRole('button', { name: 'काम पूरा करें', exact: true }).click();
  await expect(slab.locator('[data-cube-results]')).toBeVisible();
  await expect(slab.locator('[data-stage-checks] input').first()).toBeDisabled();

  // The pour date cannot be moved back quietly to get round the wait.
  await slab.getByText('और जानकारी', { exact: true }).click();
  await expect(slab.locator('#start-slab-concrete\\@0')).toBeDisabled();
  await expect(slab.locator('#finish-slab-concrete\\@0')).toHaveCount(0);

  const props = await open('prop-removal@0');
  await props.getByRole('button', { name: 'काम शुरू करें', exact: true }).click();
  await expect(stop).toContainText('7 दिन पूरे होने से पहले');
  await expect(stop.locator('summary')).toHaveCount(0);

  await page.getByRole('button', { name: 'आज', exact: true }).click();
  await expect(page.locator('[data-attention]')).toContainText('तराई चालू रखें');
  await expect(page.locator('[data-attention]')).toContainText('मैंने साइट पर देखा');
});

test('writes and closes a fault without a 3D model, and prints only the wage sheet', async ({
  page,
}) => {
  await newHouse(page);
  await page.getByRole('button', { name: 'कमी लिखें' }).click();
  await page.locator('#cp-issue-text').fill('रसोई की दीवार में दरार');
  await page.getByRole('button', { name: 'कमी सहेजें' }).click();
  await expect(page.locator('[data-attention]')).toContainText('दरार');
  await page.getByRole('button', { name: 'ठीक हो गई' }).click();
  await page.getByLabel('मरम्मत किसने देखी?').fill('वर्मा');
  await page.getByRole('button', { name: 'कमी बंद करें' }).click();
  await expect(page.locator('[data-attention]')).not.toContainText('दरार');

  await page.getByRole('button', { name: 'मज़दूर', exact: true }).click();
  await page.getByRole('button', { name: 'मज़दूर जोड़ें' }).click();
  await page.locator('#cp-worker-name').fill('राम');
  await page.locator('#cp-worker-wage').fill('९००');
  await page.getByRole('button', { name: 'मज़दूर सहेजें' }).click();
  await expect(page.getByRole('button', { name: 'अगला दिन' })).toBeDisabled();
  const full = page.getByRole('button', { name: 'पूरा', exact: true });
  await full.click();
  await expect(full).toHaveAttribute('aria-pressed', 'true');
  await full.click();
  await expect(full).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('tab', { name: 'साप्ताहिक शीट' }).click();
  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.printed =
        document.querySelector('[data-print-alone]')?.textContent ?? '';
    };
  });
  await page.getByRole('button', { name: 'सप्ताह शीट प्रिंट करें' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-printed', /राम.*/s);
  await expect(page.locator('html')).toHaveAttribute('data-printed', /हस्ताक्षर/);
});
