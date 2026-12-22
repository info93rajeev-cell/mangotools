import { expect, type Page, test } from '@playwright/test';

/** Rajeev, 23 Dec 2026: a film of the app must run once a role is chosen, with hold, go on and skip. */
test.use({ storageState: { cookies: [], origins: [] } });

const guide = (page: Page) => page.getByRole('dialog', { name: /ऐप कैसे चलाएँ/ });
const chooseOwner = (page: Page) => page.getByRole('button', { name: /मालिक/ }).first().click();

test('the owner guide runs by itself, can be held, continued and skipped, and opens once', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/construction-project-planner');
  await chooseOwner(page);
  const film = guide(page);
  const heading = film.getByRole('heading', { level: 3 });
  await expect(heading).toContainText('1.');
  await expect(heading).toContainText('2.', { timeout: 12_000 });

  await film.getByRole('button', { name: 'रोकें' }).click();
  const running = () =>
    film.evaluate(
      (node) =>
        node.getAnimations({ subtree: true }).filter((item) => item.playState === 'running').length,
    );
  await expect.poll(running).toBe(0);
  await film.getByRole('button', { name: 'चलाएँ' }).click();
  await expect(film.getByRole('button', { name: 'रोकें' })).toBeVisible();

  await film.getByRole('button', { name: 'छोड़ें' }).click();
  await expect(film).toBeHidden();
  await page.reload();
  await chooseOwner(page);
  await expect(page.getByText(/कदम 1/).first()).toBeVisible();
  await expect(film).toBeHidden();
});

test('the engineer guide reaches its end and can be opened again from the menu', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/construction-project-planner');
  await page
    .getByRole('button', { name: /इंजीनियर/ })
    .first()
    .click();
  const film = guide(page);
  for (let step = 1; step < 6; step += 1) await film.getByRole('button', { name: 'आगे' }).click();
  await film.getByRole('button', { name: 'अब शुरू करें' }).click();
  await expect(film).toBeHidden();
  await page.getByRole('button', { name: /मेनू/ }).click();
  await page.getByRole('button', { name: 'ऐप कैसे चलाएँ' }).click();
  await expect(film).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(film).toBeHidden();
});

test('with reduced motion the guide waits for the person', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/construction-project-planner');
  await chooseOwner(page);
  await expect(guide(page).getByRole('button', { name: 'चलाएँ' })).toBeVisible();
});
