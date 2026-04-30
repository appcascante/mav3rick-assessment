import { expect, type Locator, type Page } from '@playwright/test';
import type { LeadData } from '../interfaces/salesforce.interface.js';
import { BasePage } from './base.page.js';

export class LeadDetailsPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  private get header(): Locator {
    return this.page.locator('lightning-formatted-name');
  }

  private get showMoreActionsButton(): Locator {
    return this.page.getByRole('button', { name: 'Show more actions' });
  }

  private get editMenuItem(): Locator {
    return this.page.getByRole('menuitem', { name: 'Edit' });
  }

  private get convertMenuItem(): Locator {
    return this.page.getByRole('menuitem', { name: 'Convert' });
  }

  private get deleteMenuItem(): Locator {
    return this.page.getByRole('menuitem', { name: 'Delete' });
  }

  private get deleteDialog(): Locator {
    return this.page.getByRole('dialog', { name: /delete/i });
  }

  private get deleteButton(): Locator {
    return this.deleteDialog.getByRole('button', { name: 'Delete', exact: true });
  }

  private get detailsTitle(): Locator {
    return this.page.locator('records-highlights-details-item')
      .filter({ has: this.page.getByText('Title', { exact: true }) })
      .locator('lightning-formatted-text');
  }

  private get detailsCompany(): Locator {
    return this.page.locator('records-highlights-details-item')
      .filter({ has: this.page.getByText('Company', { exact: true }) })
      .locator('lightning-formatted-text');
  }

  private get detailsEmail(): Locator {
    return this.page.locator('records-highlights-details-item')
      .filter({ has: this.page.getByText('Email', { exact: true }) })
      .locator('lightning-formatted-email');
  }

  private get phoneButton(): Locator {
    return this.page.getByRole('button', { name: 'Phone (2)' });
  }

  private get phoneNumber(): Locator {
    return this.page.getByRole('treeitem', { name: 'Phone +' });
  }

  private get mobileNumber(): Locator {
    return this.page.getByRole('treeitem', { name: 'Mobile +' });
  }

  private get statusPath(): Locator {
    return this.page.locator('ul[class*="path"] a[aria-selected="true"]');
  }

  private get accountName(): Locator {
    return this.page.locator('records-highlights-details-item')
      .filter({ has: this.page.getByText('Account Name', { exact: true }) })
      .locator('records-hoverable-link a');
  }

  private get opportunitiesContainer(): Locator {
    return this.page.locator('lst-related-list-single-container')
      .filter({ has: this.page.getByRole('heading', { name: 'Opportunities' }) });
  }

  async expectLeadDetails(data: Partial<LeadData>): Promise<void> {
    if (data.firstName && data.lastName) {
      await expect(this.header).toHaveText(`${data.firstName} ${data.lastName}`);
    }
    if (data.title) {
      await expect(this.detailsTitle).toHaveText(data.title);
    }
    if (data.company) {
      await expect(this.detailsCompany).toHaveText(data.company);
    }
    if (data.email) {
      await expect(this.detailsEmail).toHaveText(data.email, { ignoreCase: true });
    }
  }

  async expectPhoneNumbers(phone: string, mobile: string): Promise<void> {
    await this.phoneButton.click();
    await expect(this.phoneNumber).toContainText(phone);
    await expect(this.mobileNumber).toContainText(mobile);
  }

  async expectStatus(status: string): Promise<void> {
    await expect(this.statusPath).toHaveCount(1);
    await expect(this.statusPath).toHaveText(status);
  }

  async expectAccountName(name: string): Promise<void> {
    await expect(this.accountName).toHaveText(name);
  }

  async expectOpportunityVisible(name: string): Promise<void> {
    await expect(this.opportunitiesContainer).toContainText(name);
  }

  async openEditForm(): Promise<void> {
    await this.showMoreActionsButton.click();
    await this.editMenuItem.click();
  }

  async openConvertDialog(): Promise<void> {
    await this.showMoreActionsButton.click();
    await this.convertMenuItem.click();
  }

  async deleteLead(): Promise<void> {
    await this.showMoreActionsButton.click();
    await this.deleteMenuItem.click();
    await this.deleteButton.click();
  }
}
