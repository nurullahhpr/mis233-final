import { expect, test } from '@playwright/test';

const SETTINGS_PAGE = '/connections/datasources/edit/campus-weather';

// Both settings tests save the same data source, so they cannot run at the same time.
test.describe.configure({ mode: 'serial' });

test('connects to the weather API', async ({ page }) => {
  await page.goto(SETTINGS_PAGE);
  await page.getByRole('button', { name: /test/i }).click();
  await expect(page.getByText('Connected to the weather API')).toBeVisible();
});

test('explains the problem when the API cannot be reached', async ({ page }) => {
  await page.route('**/v1/forecast**', (route) => route.fulfill({ status: 502, body: '' }));
  await page.goto(SETTINGS_PAGE);
  await page.getByRole('button', { name: /test/i }).click();
  await expect(page.getByText(/Cannot reach the weather API/).first()).toBeVisible();
});

test('shows the query options', async ({ page }) => {
  await page.goto('/d/mis233-final?editPanel=3');
  for (const id of ['location', 'variable', 'operation']) {
    await expect(page.locator(`#query-editor-${id}`).first()).toBeVisible({ timeout: 30_000 });
  }
});
