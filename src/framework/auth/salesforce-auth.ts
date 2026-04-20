import { existsSync } from 'fs';
import { mkdir } from 'fs/promises';
import path from 'path';
import { expect, Locator, Page } from '@playwright/test';
import { GmailClient } from '../api/clients/gmail.client.js';
import { getRequiredEnv } from '../core/config/env.js';

async function getVerificationCodeFromGmail(): Promise<string> {
  const gmailClient = new GmailClient();

  return gmailClient.getUnreadSalesforceVerificationCode({
    timeoutMs: 60_000,
    pollIntervalMs: 3_000,
  });
}

function normalizeProjectName(projectName: string): string {
  return projectName.replace(/^setup-/, '').replace(/\s+/g, '-').toLowerCase();
}

export function getSalesforceStorageStatePath(projectName: string): string {
  return path.join(process.cwd(), 'playwright', '.auth', `${normalizeProjectName(projectName)}.json`);
}

export function hasSalesforceStorageState(projectName: string): boolean {
  return existsSync(getSalesforceStorageStatePath(projectName));
}

async function persistSalesforceStorageState(page: Page, projectName: string): Promise<void> {
  const storageStatePath = getSalesforceStorageStatePath(projectName);

  await mkdir(path.dirname(storageStatePath), { recursive: true });
  await page.context().storageState({ path: storageStatePath });
}

export async function ensureAuthenticatedSalesforceSession(
  page: Page,
  projectName?: string
): Promise<void> {
  const mainLoginContainer: Locator = page.locator('#main #content');
  const usernameInput: Locator = mainLoginContainer.getByRole('textbox', { name: 'Username' });
  const passwordInput: Locator = mainLoginContainer.getByRole('textbox', { name: 'Password' });
  const loginButton: Locator = mainLoginContainer.getByRole('button', { name: 'Log In' });
  const verificationCodeInput: Locator = mainLoginContainer.getByRole('textbox', { name: 'Verification Code' });
  const verifyButton: Locator = mainLoginContainer.getByRole('button', { name: 'Verify' });
  const landingScreenContentContainer: Locator = page.locator('.contentArea');
  const verificationProblemHeading: Locator = page.getByRole('heading', { name: 'Problem Verifying Your Identity' });
  const verificationProblemMessage: Locator = page.getByText("We can't send you a verification code right now.");

  const salesforceLoginUrl = getRequiredEnv('SALESFORCE_LOGIN_URL');

  await page.goto(salesforceLoginUrl);

  await expect(
    landingScreenContentContainer.or(mainLoginContainer).or(verificationProblemHeading)
  ).toBeVisible({ timeout: 20_000 });

  if (await verificationProblemHeading.isVisible()) {
    const details =
      (await verificationProblemMessage.textContent())?.trim() ??
      'Salesforce could not send a verification code.';
    throw new Error(`Salesforce verification failed before Gmail polling started: ${details}`);
  }

  if (await landingScreenContentContainer.isVisible()) {
    if (projectName) {
      await persistSalesforceStorageState(page, projectName);
    }

    return;
  }

  await usernameInput.fill(getRequiredEnv('SALESFORCE_USERNAME'));
  await passwordInput.fill(getRequiredEnv('SALESFORCE_PASSWORD'));
  await loginButton.click();

  await expect(
    landingScreenContentContainer.or(verificationCodeInput).or(verificationProblemHeading)
  ).toBeVisible({ timeout: 20_000 });

  if (await verificationProblemHeading.isVisible()) {
    const details =
      (await verificationProblemMessage.textContent())?.trim() ??
      'Salesforce could not send a verification code.';
    throw new Error(`Salesforce verification failed before Gmail polling started: ${details}`);
  }

  if (await verificationCodeInput.isVisible()) {
    const code = await getVerificationCodeFromGmail();
    await verificationCodeInput.fill(code);
    await verifyButton.click();
  }

  await expect(landingScreenContentContainer).toBeVisible({ timeout: 30_000 });

  if (projectName) {
    await persistSalesforceStorageState(page, projectName);
  }
}