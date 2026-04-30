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
    return this.page.getByRole('rowheader').locator('lightning-primitive-cell-factory runtime_pipeline_inspector-name-field');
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

  async waitForLeadVisible(fullName: string, timeout = 60_000): Promise<void> {
    const row = this.getLeadRow(fullName);
    await expect(async () => {
      if ((await row.count()) === 0) {
        await this.page.evaluate(() => {
          const grid = document.querySelector('[role="grid"]') as HTMLElement | null;
          if (!grid) {
            window.scrollBy({ top: window.innerHeight, behavior: 'instant' });
            return;
          }
          let node: HTMLElement | null = grid;
          while (node && node !== document.body) {
            const style = getComputedStyle(node);
            const overflowY = style.overflowY;
            const scrollable = (overflowY === 'auto' || overflowY === 'scroll')
              && node.scrollHeight > node.clientHeight;
            if (scrollable) {
              node.scrollTop = node.scrollHeight;
              return;
            }
            node = node.parentElement;
          }
          grid.scrollIntoView({ block: 'end', behavior: 'instant' });
        });
      }
      await expect(row).toBeVisible();
    }).toPass({ timeout, intervals: [500, 1000, 1500] });
  }

  async expectLeadNotVisible(fullName: string): Promise<void> {
    await expect(this.getLeadRow(fullName)).toHaveCount(0);
  }
}
