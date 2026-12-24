import type { PluginOptions } from '@grafana/plugin-e2e';
import { defineConfig } from '@playwright/test';
import baseConfig from './.config/playwright.config';

/** Uses the installed Google Chrome, so no extra browser download is needed. */
export default defineConfig<PluginOptions>(baseConfig, {
  reporter: 'list',
  timeout: 45_000,
  use: { channel: 'chrome' },
});
