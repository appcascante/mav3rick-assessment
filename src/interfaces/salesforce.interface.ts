import { IndustryOption } from '../enums/industry-option.enum.js';
import { LeadSourceOption } from '../enums/lead-source-option.enum.js';
import { LeadStatusOption } from '../enums/lead-status-option.enum.js';
import { RatingOption } from '../enums/rating-option.enum.js';

export const salesforceLeadIdPattern = /^00Q[a-zA-Z0-9]{15}$/;

export type LeadData = {
  firstName: string;
  lastName: string;
  phone: string;
  mobile: string;
  company: string;
  title: string;
  email: string;
  website: string;
  fax: string;
  annualRevenue: number;
  numberOfEmployees: number;
  leadSource: LeadSourceOption;
  industry: IndustryOption;
  leadStatus: LeadStatusOption;
  rating: RatingOption;
};

export type SalesforceAuraCreateRecordResponse = {
  actions?: Array<{
    state?: string;
    returnValue?: {
      apiName?: string;
      id?: string;
    };
  }>;
};

export type SalesforceRecordField = {
  displayValue?: string | null;
  value?: unknown;
};

export type SalesforceRecord = {
  id?: string;
  fields?: Record<string, SalesforceRecordField>;
};