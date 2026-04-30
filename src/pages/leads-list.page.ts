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
    return this.page.locator('[role="rowheader"] a[title] span');
  }

  async clickNew(): Promise<void> {
    await this.newButton.click();
  }

  getLeadRow(fullName: string): Locator {
    return this.leadNameRows.filter({ hasText: fullName });
  }

  async clickLeadByName(fullName: string): Promise<void> {
    await this.getLeadRow(fullName).click();
  }

  private get totalLeadsKpi(): Locator {
    return this.page.getByRole('button', { name: /^Total Leads\s+\d+$/ });
  }

  private async getTotalLeadsCount(): Promise<number> {
    const text = await this.totalLeadsKpi.innerText();
    const match = text.match(/(\d+)/);
    return match ? Number(match[1]) : 0;
  }

  async waitForLeadVisible(fullName: string, timeout = 60_000): Promise<void> {
    await this.page.reload();
    const row = this.getLeadRow(fullName);

    await expect(async () => {
      const expectedTotal = await this.getTotalLeadsCount();
      let previousCount = -1;

      for (let i = 0; i < 60; i++) {
        const currentCount = await this.leadNameRows.count();
        if (expectedTotal > 0 && currentCount >= expectedTotal) break;
        if (i > 0 && currentCount === previousCount) break; // no more rows loading
        previousCount = currentCount;

        const last = this.leadNameRows.last();
        await last.scrollIntoViewIfNeeded().catch(() => {});
        await last.hover().catch(() => {});
        await this.page.mouse.wheel(0, 2000);

        await this.page.waitForTimeout(500);
      }

      await expect(row).toBeVisible();
    }).toPass({ timeout, intervals: [1000, 2000, 3000] });
  }

  async expectLeadNotVisible(fullName: string): Promise<void> {
    await expect(this.getLeadRow(fullName)).toHaveCount(0);
  }
}
