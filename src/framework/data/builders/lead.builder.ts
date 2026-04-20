import { faker } from '@faker-js/faker';
import { IndustryOption } from '../../../enums/industry-option.enum.js';
import { LeadSourceOption } from '../../../enums/lead-source-option.enum.js';
import { LeadStatusOption } from '../../../enums/lead-status-option.enum.js';
import { RatingOption } from '../../../enums/rating-option.enum.js';
import type { LeadData } from '../../../interfaces/salesforce.interface.js';

export class LeadDataBuilder {
  build(overrides: Partial<LeadData> = {}): LeadData {
    const firstName = overrides.firstName ?? faker.person.firstName();
    const lastName = overrides.lastName ?? faker.person.lastName();

    return {
      firstName,
      lastName,
      phone: faker.phone.number({ style: 'international' }),
      mobile: faker.phone.number({ style: 'international' }),
      company: faker.company.name(),
      title: faker.person.jobTitle(),
      email: faker.internet.email({ firstName, lastName }),
      website: faker.internet.url(),
      fax: faker.phone.number({ style: 'international' }),
      annualRevenue: faker.number.int({ min: 1000, max: 1_000_000 }),
      numberOfEmployees: faker.number.int({ min: 1, max: 10_000 }),
      leadSource: LeadSourceOption.Web,
      industry: IndustryOption.Agriculture,
      leadStatus: LeadStatusOption.WorkingContacted,
      rating: RatingOption.Hot,
      ...overrides,
    };
  }
}
