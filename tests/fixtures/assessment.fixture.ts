import { test as base } from '@playwright/test';
import { SalesAppPage } from '../../src/pages/sales-app.page.js';
import { LeadsListPage } from '../../src/pages/leads-list.page.js';
import { LeadFormComponent } from '../../src/pages/components/lead-form.component.js';
import { LeadDetailsPage } from '../../src/pages/lead-details.page.js';
import { LeadConvertModal } from '../../src/pages/components/lead-convert-modal.component.js';

type AssessmentFixtures = {
  salesApp: SalesAppPage;
  leadsList: LeadsListPage;
  leadForm: LeadFormComponent;
  leadDetails: LeadDetailsPage;
  leadConvertModal: LeadConvertModal;
};

export const test = base.extend<AssessmentFixtures>({
  salesApp: async ({ page }, use) => {
    await use(new SalesAppPage(page));
  },
  leadsList: async ({ page }, use) => {
    await use(new LeadsListPage(page));
  },
  leadForm: async ({ page }, use) => {
    await use(new LeadFormComponent(page));
  },
  leadDetails: async ({ page }, use) => {
    await use(new LeadDetailsPage(page));
  },
  leadConvertModal: async ({ page }, use) => {
    await use(new LeadConvertModal(page));
  },
});

export { expect } from '@playwright/test';
