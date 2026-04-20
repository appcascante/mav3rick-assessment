import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page.js';

export class LeadsListPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  private get inspectorActionBar(): Locator {
    return this.page.locator('[class*="inspectorActionsBar"]');
  }

  private get newButton(): Locator {
    return this.inspectorActionBar.getByRole('button', { name: 'New' });
  }

  private get leadNameRows(): Locator {
    return this.page.getByRole('rowheader');
  }

  async clickNew(): Promise<void> {
    await this.newButton.click();
  }

  getLeadRow(fullName: string): Locator {
    return this.leadNameRows.filter({ hasText: fullName });
  }

  async clickLeadByName(fullName: string): Promise<void> {
    await this.getLeadRow(fullName).locator('a').click();
  }

  async waitForLeadVisible(fullName: string, timeout = 30_000): Promise<void> {
    const row = this.getLeadRow(fullName);
    await expect(async () => {
      await this.page.getByRole('row').last().evaluate((el) => {
        el.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
      await expect(row).toBeVisible();
    }).toPass({ timeout });
  }

  async expectLeadNotVisible(fullName: string): Promise<void> {
    await expect(this.getLeadRow(fullName)).toHaveCount(0);
  }
}
