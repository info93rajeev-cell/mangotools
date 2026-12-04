import { expect, type Page, test } from '@playwright/test';

const PLANNER_PATH = '/construction-project-planner';
const ANALYTICS_URL = /cloudflareinsights|cdn-cgi\/rum|analytics/i;

async function expectNoAnalytics(page: Page, url: string) {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (ANALYTICS_URL.test(request.url())) requests.push(request.url());
  });
  await page.goto(url);
  await expect(page.getByRole('button', { name: 'Sample Project' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(requests).toEqual([]);
}

test('the built Construction Planner loads no analytics resources', async ({ page }) => {
  await expectNoAnalytics(page, PLANNER_PATH);
});

test('the live Construction Planner loads no analytics resources', async ({ page }) => {
  test.skip(
    process.env.CHECK_LIVE_CONSTRUCTION_PRIVACY !== '1',
    'Enable after Cloudflare automatic RUM setup is disabled (issue #406).',
  );
  await expectNoAnalytics(page, `https://beyandtheai.com${PLANNER_PATH}`);
});
