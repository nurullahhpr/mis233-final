import { expect, test } from '@playwright/test';

// Needs the Grafana from ../run-grafana.sh or ../docker-compose.yaml.
test('loads in Grafana, shows the name and tests a clicked fault', async ({ page }) => {
  await page.goto('/d/mis233-final?kiosk');
  await expect(page.getByText('Developed by Nurullah Esat Heper, Fall 2026').first()).toBeVisible({ timeout: 30_000 });

  const chart = page.getByTestId('blindspot-chart').first();
  await expect(chart).toBeVisible();
  const box = await chart.boundingBox();
  await chart.click({ position: { x: box!.width / 2, y: 25 } });
  await expect(page.getByText(/^Your spike:/)).toBeVisible();
  await expect(page.getByTestId('blindspot-verdict').first()).toHaveText(/Caught|Missed/);
});
