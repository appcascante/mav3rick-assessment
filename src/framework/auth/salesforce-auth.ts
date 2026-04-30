import { existsSync } from 'fs';
import { mkdir } from 'fs/promises';
import path from 'path';
import { expect, Locator, Page } from '@playwright/test';
import { GmailClient } from '../api/clients/gmail.client.js';
import { getRequiredEnv } from '../core/config/env.js';

async function getVerificationCodeFromGmail(notBefore: Date): Promise<string> {
  const gmailClient = new GmailClient();

  return gmailClient.getUnreadSalesforceVerificationCode({
    timeoutMs: 60_000,
    pollIntervalMs: 3_000,
    notBefore,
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
  const usernameInput: Locator = page.getByRole('textbox', { name: 'Username' });
  const passwordInput: Locator = page.getByRole('textbox', { name: 'Password' });
  const loginButton: Locator = page.getByRole('button', { name: 'Log In' });
  const verificationCodeInput: Locator = page.getByRole('textbox', { name: 'Verification Code' });
  const verifyButton: Locator = page.getByRole('button', { name: 'Verify' });
  const landingScreenContentContainer: Locator = page.locator('.contentArea');
  const verificationProblemHeading: Locator = page.getByRole('heading', { name: 'Problem Verifying Your Identity' });
  const verificationProblemMessage: Locator = page.getByText("We can't send you a verification code right now.");
  const invalidCredentialsError: Locator = page.getByText(
    'Please check your username and password',
    { exact: false }
  );

  const salesforceLoginUrl = getRequiredEnv('SALESFORCE_LOGIN_URL');

  await page.goto(salesforceLoginUrl);

  await expect(
    landingScreenContentContainer.or(usernameInput).or(verificationProblemHeading)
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
  
  await usernameInput.click();
  await usernameInput.pressSequentially(getRequiredEnv('SALESFORCE_USERNAME'), { delay: 30 });
  await passwordInput.click();
  await passwordInput.pressSequentially(getRequiredEnv('SALESFORCE_PASSWORD'), { delay: 30 });
  // Capture the moment we trigger the login so the Gmail poller can ignore
  // any older verification emails sitting unread from previous attempts.
  const loginInitiatedAt = new Date();
  await loginButton.click();

  await expect(
    landingScreenContentContainer
      .or(verificationCodeInput)
      .or(verificationProblemHeading)
      .or(invalidCredentialsError)
  ).toBeVisible({ timeout: 20_000 });

  if (await invalidCredentialsError.isVisible()) {
    throw new Error(
      'Salesforce rejected the credentials in SALESFORCE_USERNAME / SALESFORCE_PASSWORD. ' +
      'Verify them in the .env file (the password may have expired or been reset).'
    );
  }

  if (await verificationProblemHeading.isVisible()) {
    const details =
      (await verificationProblemMessage.textContent())?.trim() ??
      'Salesforce could not send a verification code.';
    throw new Error(`Salesforce verification failed before Gmail polling started: ${details}`);
  }

  if (await verificationCodeInput.isVisible()) {
    const code = await getVerificationCodeFromGmail(loginInitiatedAt);
    await verificationCodeInput.fill(code);
    await verifyButton.click();
  }

  await expect(landingScreenContentContainer).toBeVisible({ timeout: 30_000 });

  if (projectName) {
    await persistSalesforceStorageState(page, projectName);
  }
}