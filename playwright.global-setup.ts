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

      await ensureAuthenticatedSalesforceSession(page, project.name);
      await context.close();
    } finally {
      await browser.close();
    }
  }
}