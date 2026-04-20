import type { Page, Response } from '@playwright/test';
import type {
	SalesforceAuraCreateRecordResponse,
	SalesforceRecord,
} from '../../src/interfaces/salesforce.interface.js';

export async function waitForLeadCreateResponse(page: Page): Promise<Response> {
	return page.waitForResponse(
		(response) =>
			response.request().method() === 'POST' &&
			response.url().includes('createRecord') &&
			response.status() === 200
	);
}

export async function waitForLeadConvertResponse(page: Page): Promise<Response> {
	return page.waitForResponse(
		(response) =>
			response.request().method() === 'POST' &&
			response.url().includes('convertLead') &&
			response.status() === 200
	);
}

export async function waitForLeadConvertRecordLayoutResponse(page: Page): Promise<Response> {
	return page.waitForResponse(
		(response) =>
			response.request().method() === 'POST' &&
			response.url().includes('RecordLayoutBroker.getRecordAndLayout') &&
			response.status() === 200
	);
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

export function findRecordByEntityName(
	payload: unknown,
	entityName: 'Opportunity' | 'Account'
): SalesforceRecord | undefined {
	if (!isObject(payload)) {
		return undefined;
	}

	const entityValue = payload[entityName];
	if (isObject(entityValue) && isObject(entityValue.record)) {
		return entityValue.record as SalesforceRecord;
	}

	for (const value of Object.values(payload)) {
		const record = findRecordByEntityName(value, entityName);
		if (record) {
			return record;
		}
	}

	return undefined;
}

export function extractSalesforceRecordId(record: SalesforceRecord | undefined): string | undefined {
	if (!record) {
		return undefined;
	}

	const idField = record.fields?.Id;
	if (idField && typeof idField.value === 'string') {
		return idField.value;
	}

	return typeof record.id === 'string' ? record.id : undefined;
}

export function extractLeadIdFromCreateRecordPayload(
	payload: SalesforceAuraCreateRecordResponse
): string | undefined {
	return payload.actions
		?.find((action) => action.state === 'SUCCESS' && action.returnValue?.apiName === 'Lead')
		?.returnValue?.id;
}
