import { expect, type Locator, type Page } from '@playwright/test';
import type { LeadData } from '../../interfaces/salesforce.interface.js';
import type { IndustryOption } from '../../enums/industry-option.enum.js';
import type { LeadSourceOption } from '../../enums/lead-source-option.enum.js';
import type { LeadStatusOption } from '../../enums/lead-status-option.enum.js';
import type { RatingOption } from '../../enums/rating-option.enum.js';
import { BasePage } from '../base.page.js';

export class LeadFormComponent extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  private get form(): Locator {
    return this.page.locator('records-base-record-form');
  }

  private get firstNameInput(): Locator {
    return this.form.getByRole('textbox', { name: 'First Name' });
  }

  private get lastNameInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Last Name' });
  }

  private get phoneInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Phone' });
  }

  private get mobileInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Mobile' });
  }

  private get companyInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Company' });
  }

  private get titleInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Title' });
  }

  private get emailInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Email' });
  }

  private get leadSourceCombobox(): Locator {
    return this.form.getByRole('combobox', { name: 'Lead Source' });
  }

  private get websiteInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Website' });
  }

  private get faxInput(): Locator {
    return this.form.getByRole('textbox', { name: 'Fax' });
  }

  private get industryCombobox(): Locator {
    return this.form.getByRole('combobox', { name: 'Industry' });
  }

  private get leadStatusCombobox(): Locator {
    return this.form.getByRole('combobox', { name: 'Lead Status' });
  }

  private get annualRevenueInput(): Locator {
    return this.form.getByRole('spinbutton', { name: 'Annual Revenue' });
  }

  private get ratingCombobox(): Locator {
    return this.form.getByRole('combobox', { name: 'Rating' });
  }

  private get numberOfEmployeesInput(): Locator {
    return this.form.getByRole('spinbutton', { name: 'No. of Employees' });
  }

  private get saveButton(): Locator {
    return this.page.getByRole('button', { name: 'Save', exact: true });
  }

  private get errorBanner(): Locator {
    return this.page.getByText('We hit a snag.');
  }

  private get errorFieldLinks(): Locator {
    return this.page.locator('ul.errorsList li a');
  }

  /**
   * Salesforce Lightning leaves stale combobox option panels in the DOM after
   * they close, so a plain `getByRole('option', { name })` may match a hidden
   * item from an earlier interaction and `click()` will hang waiting for it to
   * become visible. Filter to the visible option in the freshly-opened panel.
   */
  private async clickComboboxOption(name: string): Promise<void> {
    const option = this.page
      .getByRole('option', { name, exact: true })
      .locator('visible=true');

    await option.first().click();
  }

  async expectVisible(): Promise<void> {
    await expect(this.form).toBeVisible();
  }

  async fillLeadForm(data: LeadData): Promise<void> {
    await this.firstNameInput.fill(data.firstName);
    await this.lastNameInput.fill(data.lastName);
    await this.phoneInput.fill(data.phone);
    await this.mobileInput.fill(data.mobile);
    await this.companyInput.fill(data.company);
    await this.titleInput.fill(data.title);
    await this.emailInput.fill(data.email);

    await this.leadSourceCombobox.click();
    await this.clickComboboxOption(data.leadSource);

    await this.websiteInput.fill(data.website);
    await this.faxInput.fill(data.fax);

    await this.industryCombobox.click();
    await this.clickComboboxOption(data.industry);

    await this.leadStatusCombobox.click();
    await this.clickComboboxOption(data.leadStatus);

    await this.annualRevenueInput.fill(data.annualRevenue.toString());

    await this.ratingCombobox.click();
    await this.clickComboboxOption(data.rating);

    await this.numberOfEmployeesInput.fill(data.numberOfEmployees.toString());
  }

  async setLeadSource(source: LeadSourceOption): Promise<void> {
    await this.leadSourceCombobox.click();
    await this.clickComboboxOption(source);
  }

  async setIndustry(industry: IndustryOption): Promise<void> {
    await this.industryCombobox.click();
    await this.clickComboboxOption(industry);
  }

  async setLeadStatus(status: LeadStatusOption): Promise<void> {
    await this.leadStatusCombobox.click();
    await this.clickComboboxOption(status);
  }

  async setRating(rating: RatingOption): Promise<void> {
    await this.ratingCombobox.click();
    await this.clickComboboxOption(rating);
  }

  async expectValidationError(expectedFields: string[]): Promise<void> {
    await expect(this.errorBanner).toBeVisible();
    const fieldTexts = await this.errorFieldLinks.allTextContents();
    for (const field of expectedFields) {
      expect(fieldTexts, `Expected validation error to list "${field}"`).toContain(field);
    }
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }
}
