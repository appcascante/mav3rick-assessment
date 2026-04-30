import { mkdir } from 'fs/promises';
import path from 'path';

import { chromium, firefox, type FullConfig, webkit } from '@playwright/test';

import {
  ensureAuthenticatedSalesforceSession,
  getSalesforceStorageStatePath,
  hasSalesforceStorageState,
} from './src/framework/auth/salesforce-auth.js';

const browserTypes = {
  chromium,
  firefox,
  webkit,
};

export default async function globalSetup(config: FullConfig): Promise<void> {
  for (const project of config.projects) {
    if (!(project.name in browserTypes)) {
      continue;
    }

    if (hasSalesforceStorageState(project.name)) {
      continue;
    }

    const storageStatePath = getSalesforceStorageStatePath(project.name);
    await mkdir(path.dirname(storageStatePath), { recursive: true });

    const browser = await browserTypes[project.name as keyof typeof browserTypes].launch();

    try {
      const context = await browser.newContext();
      const page = await context.newPage();

      try {
        await ensureAuthenticatedSalesforceSession(page, project.name);
      } catch (error) {
        const debugPath = path.join(process.cwd(), 'test-results', `auth-failure-${project.name}.png`);
        await mkdir(path.dirname(debugPath), { recursive: true });
        await page.screenshot({ path: debugPath, fullPage: true }).catch(() => {});
        throw error;
      }
      await context.close();
    } finally {
      await browser.close();
    }
  }
}