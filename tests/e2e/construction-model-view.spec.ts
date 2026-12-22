import { expect, test } from '@playwright/test';

/** Rajeev, 23 Dec 2026: the page stuck over drawings, and no tab showed what was open. */
test('the page scrolls over the 3D view and over a drawing, and the open tab is marked', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/construction-project-planner');
  await page.getByRole('button', { name: /मेनू/ }).click();
  await page
    .getByRole('button', { name: /उदाहरण/ })
    .first()
    .click();
  const wheelMovesPage = async (selector: string) => {
    const target = page.locator(selector).first();
    await target.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    const box = await target.boundingBox();
    if (!box) throw new Error(`${selector} has no size`);
    await page.mouse.move(box.x + box.width / 2, box.y + 150);
    const before = await page.evaluate(() => window.scrollY);
    await expect
      .poll(async () => {
        await page.mouse.wheel(0, 400);
        return page.evaluate(() => window.scrollY);
      })
      .toBeGreaterThan(before);
  };
  const site = page.getByRole('button', { name: 'साइट', exact: true });
  if (await site.isVisible()) await site.click();
  await page.getByRole('tab', { name: /3D/ }).click();
  await expect(page.getByRole('heading', { name: 'घर की प्रगति 3D में' })).toBeVisible();
  const view = page.locator('canvas[aria-label*="3D"]');
  // Without WebGL the list is shown and there is nothing to scroll over.
  if (await view.isVisible()) await wheelMovesPage('canvas[aria-label*="3D"]');

  await page
    .getByRole('button', { name: /घर मालिक/ })
    .first()
    .click();
  await page.getByRole('tab', { name: /ड्रॉइंग/ }).click();
  await expect(page.getByRole('tab', { selected: true })).toContainText('ड्रॉइंग');
  await expect(page.locator('canvas[aria-label="Page 1"]')).toBeVisible();
  await wheelMovesPage('[class*="canvasViewport"]');
});
