import { type Locator, type Page } from '@playwright/test';

export abstract class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private get lightningSpinner(): Locator {
    return this.page.locator('lightning-spinner');
  }

  async waitForLightningReady(timeout = 10_000): Promise<void> {
    await this.lightningSpinner.first().waitFor({ state: 'hidden', timeout }).catch(() => {
    });
  }
}
