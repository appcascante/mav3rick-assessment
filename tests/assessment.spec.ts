import { faker } from '@faker-js/faker';
import { ensureAuthenticatedSalesforceSession } from '../src/framework/auth/salesforce-auth.js';
import { LeadDataBuilder } from '../src/framework/data/builders/lead.builder.js';
import {
  salesforceLeadIdPattern,
  type SalesforceAuraCreateRecordResponse,
} from '../src/interfaces/salesforce.interface.js';
import {
  extractLeadIdFromCreateRecordPayload,
  extractSalesforceRecordId,
  findRecordByEntityName,
  waitForLeadConvertRecordLayoutResponse,
  waitForLeadConvertResponse,
  waitForLeadCreateResponse,
} from './helpers/assessment-helpers.js';
import { test, expect } from './fixtures/assessment.fixture.js';
import { LeadStatusOption } from '../src/enums/lead-status-option.enum.js';

test.describe('Assessment', () => {
  test('Lead Creation — Required Field Validation', async ({
    page, salesApp, leadsList, leadForm,
  }, testInfo) => {
    await ensureAuthenticatedSalesforceSession(page, testInfo.project.name);
    await salesApp.navigateToHome();
    await salesApp.ensureSalesAppVisible();
    await salesApp.navigateToLeads();

    await leadsList.clickNew();
    await leadForm.expectVisible();

    await leadForm.setLeadStatus(LeadStatusOption.None);
    await leadForm.save();

    await leadForm.expectValidationError(['Name', 'Company', 'Lead Status']);
  });

  test('Lead Creation & Management', async ({
    page, salesApp, leadsList, leadForm, leadDetails,
  }, testInfo) => {
    const lead = new LeadDataBuilder().build();
    const fullName = `${lead.firstName} ${lead.lastName}`;

    await ensureAuthenticatedSalesforceSession(page, testInfo.project.name);
    await salesApp.navigateToHome();
    await salesApp.ensureSalesAppVisible();
    await salesApp.navigateToLeads();

    await leadsList.clickNew();
    await leadForm.expectVisible();
    await leadForm.fillLeadForm(lead);

    const createLeadResponsePromise = waitForLeadCreateResponse(page);
    await leadForm.save();
    const createLeadResponse = await createLeadResponsePromise;

    await leadDetails.expectLeadDetails(lead);
    await leadDetails.expectPhoneNumbers(lead.phone, lead.mobile);
    await leadDetails.expectStatus(LeadStatusOption.WorkingContacted);

    const createLeadPayload = (await createLeadResponse.json()) as SalesforceAuraCreateRecordResponse;
    const leadId = extractLeadIdFromCreateRecordPayload(createLeadPayload);
    expect(leadId, 'Expected a Salesforce Lead ID in the createRecord response payload').toBeDefined();
    expect(leadId, 'Expected Lead ID to be an 18-character Salesforce ID').toMatch(salesforceLeadIdPattern);

    await leadDetails.openEditForm();
    await leadForm.expectVisible();
    await leadForm.setLeadStatus(LeadStatusOption.ClosedConverted);
    await leadForm.save();

    await leadDetails.expectLeadDetails({ firstName: lead.firstName, lastName: lead.lastName });
    await leadDetails.expectStatus(LeadStatusOption.ClosedConverted);

    await leadDetails.deleteLead();
    await leadsList.expectLeadNotVisible(fullName);
  });

  test('Lead → Opportunity Conversion', async ({
    page, salesApp, leadsList, leadForm, leadDetails, leadConvertModal,
  }, testInfo) => {
    const lead = new LeadDataBuilder().build();
    const fullName = `${lead.firstName} ${lead.lastName}`;
    const accountName = faker.company.name();
    const opportunityName = faker.commerce.productName();

    await ensureAuthenticatedSalesforceSession(page, testInfo.project.name);
    await salesApp.navigateToHome();
    await salesApp.ensureSalesAppVisible();
    await salesApp.navigateToLeads();

    await leadsList.clickNew();
    await leadForm.expectVisible();
    await leadForm.fillLeadForm(lead);

    const createLeadResponsePromise = waitForLeadCreateResponse(page);
    await leadForm.save();
    await createLeadResponsePromise;

    await leadDetails.openConvertDialog();
    await leadConvertModal.fillConvertForm(accountName, opportunityName);

    const convertLeadResponsePromise = waitForLeadConvertResponse(page);
    const convertRecordLayoutResponsePromise = waitForLeadConvertRecordLayoutResponse(page);
    await leadConvertModal.clickConvert();
    await convertLeadResponsePromise;
    const convertRecordLayoutResponse = await convertRecordLayoutResponsePromise;

    const convertRecordLayoutPayload = await convertRecordLayoutResponse.json();
    const opportunityId = extractSalesforceRecordId(
      findRecordByEntityName(convertRecordLayoutPayload, 'Opportunity')
    );
    const accountId = extractSalesforceRecordId(
      findRecordByEntityName(convertRecordLayoutPayload, 'Account')
    );

    expect(
      opportunityId,
      'Expected Opportunity.Id in the RecordLayoutBroker.getRecordAndLayout response payload'
    ).toBeDefined();
    expect(
      accountId,
      'Expected Account.Id in the RecordLayoutBroker.getRecordAndLayout response payload'
    ).toBeDefined();

    await leadConvertModal.expectConversionSuccess();
    await leadConvertModal.goToLeads();

    await leadsList.waitForLeadVisible(fullName);
    await leadsList.clickLeadByName(fullName);

    await leadDetails.expectAccountName(accountName);
    await leadDetails.expectOpportunityVisible(opportunityName);

    await leadDetails.deleteLead();
    await leadsList.expectLeadNotVisible(fullName);
  });
});