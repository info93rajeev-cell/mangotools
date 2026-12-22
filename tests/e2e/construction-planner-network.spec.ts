import { expect, type Page, test } from '@playwright/test';

const PLANNER_PATH = '/construction-project-planner';
const ANALYTICS_URL = /cloudflareinsights|cdn-cgi\/rum|analytics/i;

async function expectNoAnalytics(page: Page, url: string, observeForMs = 0) {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (ANALYTICS_URL.test(request.url())) requests.push(request.url());
  });
  await page.goto(url);
  await page.getByRole('button', { name: 'मेनू', exact: true }).click();
  await expect(page.getByRole('button', { name: 'उदाहरण प्रोजेक्ट', exact: true })).toBeVisible();
  await page.waitForLoadState('networkidle');
  if (observeForMs > 0) await page.waitForTimeout(observeForMs);
  expect(requests).toEqual([]);
}

test('the built Construction Planner loads no analytics resources', async ({ page }) => {
  await expectNoAnalytics(page, PLANNER_PATH);
});

test('the live Construction Planner loads no analytics resources', async ({ page }) => {
  test.skip(
    process.env.CHECK_LIVE_CONSTRUCTION_PRIVACY !== '1',
    'The deployed route is checked on nightly and manual CI, or by opting in locally.',
  );
  await expectNoAnalytics(page, `https://beyandtheai.com${PLANNER_PATH}`, 5_000);
});
