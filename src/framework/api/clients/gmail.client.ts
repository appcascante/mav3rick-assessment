import { google, gmail_v1 } from 'googleapis';

import { getEnv, getRequiredEnv } from '../../core/config/env.js';

export type SalesforceVerificationCodeOptions = {
  timeoutMs?: number;
  pollIntervalMs?: number;
};

export class GmailClient {
  private readonly gmail: gmail_v1.Gmail;
  private readonly userId: string;

  public constructor() {
    const auth = new google.auth.OAuth2(
      getRequiredEnv('GMAIL_CLIENT_ID'),
      getRequiredEnv('GMAIL_CLIENT_SECRET'),
      getRequiredEnv('GMAIL_REDIRECT_URI')
    );

    auth.setCredentials({
      refresh_token: getRequiredEnv('GMAIL_REFRESH_TOKEN'),
    });

    this.gmail = google.gmail({ version: 'v1', auth });
    this.userId = getEnv('GMAIL_USER_ID') ?? 'me';
  }

  public async getUnreadSalesforceVerificationCode(
    options: SalesforceVerificationCodeOptions = {}
  ): Promise<string> {
    const timeoutMs = options.timeoutMs ?? 60_000;
    const pollIntervalMs = options.pollIntervalMs ?? 5_000;
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      const messages = await this.findUnreadSalesforceMessages();

      for (const message of messages) {
        if (!message.id) {
          continue;
        }

        const fullMessage = await this.getMessage(message.id);
        const body = this.getPlainTextBody(fullMessage);
        const verificationCode = this.extractVerificationCode(body);

        if (!verificationCode) {
          continue;
        }

        await this.markAsRead(message.id);
        return verificationCode;
      }

      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }

    throw new Error('Timed out waiting for an unread Salesforce verification email.');
  }

  private async findUnreadSalesforceMessages(): Promise<gmail_v1.Schema$Message[]> {
    const response = await this.gmail.users.messages.list({
      userId: this.userId,
      q: 'from:noreply@salesforce.com is:unread "Verification Code:"',
      maxResults: 10,
    });

    return response.data.messages ?? [];
  }

  private async getMessage(id: string): Promise<gmail_v1.Schema$Message> {
    const response = await this.gmail.users.messages.get({
      userId: this.userId,
      id,
      format: 'full',
    });

    return response.data;
  }

  private async markAsRead(id: string): Promise<void> {
    await this.gmail.users.messages.modify({
      userId: this.userId,
      id,
      requestBody: {
        removeLabelIds: ['UNREAD'],
      },
    });
  }

  private getPlainTextBody(message: gmail_v1.Schema$Message): string {
    const payload = message.payload;
    const bodyData = payload?.body?.data ?? payload?.parts?.find((part) => part.mimeType === 'text/plain')?.body?.data;

    if (!bodyData) {
      return '';
    }

    return Buffer.from(bodyData, 'base64url').toString('utf-8');
  }

  private extractVerificationCode(body: string): string | undefined {
    const match = body.match(/Verification Code:\s*(\d+)/i);
    return match?.[1];
  }
}