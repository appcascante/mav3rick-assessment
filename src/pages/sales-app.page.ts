import { expect, type Locator, type Page } from '@playwright/test';
import { getRequiredEnv } from '../framework/core/config/env.js';
import { BasePage } from './base.page.js';

export class SalesAppPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  private get landingScreenContentContainer(): Locator {
    return this.page.locator('.contentArea');
  }

  private get appLauncherButton(): Locator {
    return this.page.getByRole('button', { name: 'App Launcher' });
  }

  private get appLauncherSearchCombobox(): Locator {
    return this.page.getByRole('combobox', { name: 'Search apps and items...' });
  }

  private get salesOption(): Locator {
    return this.page.getByRole('option', { name: 'Sales', exact: true });
  }

  private get appTitle(): Locator {
    return this.page.getByRole('heading', { name: 'Sales', exact: true });
  }

  private get leadsTab(): Locator {
    return this.page.getByRole('link', { name: 'Leads' });
  }

  private get leadsHeader(): Locator {
    return this.page.getByRole('heading', { name: 'Leads', exact: true });
  }

  async navigateToHome(): Promise<void> {
    const baseUrl = getRequiredEnv('SALESFORCE_BASE_URL');
    await this.page.goto(`${baseUrl}/lightning/page/home`);
    await expect(this.landingScreenContentContainer).toBeVisible({ timeout: 30_000 });
  }

  async openSalesApp(): Promise<void> {
    await this.appLauncherButton.click();
    await this.appLauncherSearchCombobox.click();
    await this.appLauncherSearchCombobox.pressSequentially('Sales', { delay: 50 });
    await expect(this.salesOption).toBeVisible({ timeout: 15_000 });
    await this.salesOption.click();
    await expect(this.appTitle).toBeVisible();
  }

  async ensureSalesAppVisible(): Promise<void> {
    if (!(await this.appTitle.isVisible())) {
      await this.openSalesApp();
    }
  }

  async navigateToLeads(): Promise<void> {
    await this.leadsTab.click();
    await expect(this.leadsHeader).toBeVisible();
  }
}
