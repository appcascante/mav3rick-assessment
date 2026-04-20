import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '../base.page.js';

export class LeadConvertModal extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  private get accountPanel(): Locator {
    return this.page.locator('fieldset h2').filter({ hasText: 'Account' }).locator('a');
  }

  private get accountInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Account Name *' });
  }

  private get opportunityPanel(): Locator {
    return this.page.locator('fieldset h2').filter({ hasText: 'Opportunity' }).locator('a');
  }

  private get opportunityNameInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Opportunity Name *' });
  }

  private get convertButton(): Locator {
    return this.page.getByRole('button', { name: 'Convert', exact: true });
  }

  private get successHeading(): Locator {
    return this.page.getByText('Your lead has been converted');
  }

  private get goToLeadsButton(): Locator {
    return this.page.getByRole('button', { name: 'Go to Leads' });
  }

  async fillConvertForm(accountName: string, opportunityName: string): Promise<void> {
    if ((await this.accountPanel.getAttribute('aria-expanded')) === 'false') {
      await this.accountPanel.click();
    }
    await this.accountInput.fill(accountName);

    if ((await this.opportunityPanel.getAttribute('aria-expanded')) === 'false') {
      await this.opportunityPanel.click();
    }
    await this.opportunityNameInput.fill(opportunityName);
  }

  async clickConvert(): Promise<void> {
    await this.convertButton.click();
  }

  async expectConversionSuccess(): Promise<void> {
    await expect(this.successHeading).toBeVisible();
  }

  async goToLeads(): Promise<void> {
    await this.goToLeadsButton.click();
  }
}
