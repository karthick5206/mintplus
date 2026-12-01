import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DevicePlatform } from '@prisma/client';
import { cert, initializeApp, type App } from 'firebase-admin/app';
import { getMessaging, type SendResponse } from 'firebase-admin/messaging';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger(PushService.name);
  private app: App | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  /** Same graceful-degradation pattern as EmailService/ZeptoMail: missing config disables the
   * feature with a log line instead of crashing the app, since this can't be configured until a
   * Firebase service-account key is generated and dropped into the environment. */
  onModuleInit(): void {
    const raw = this.config.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON');
    if (!raw) {
      this.logger.warn('FIREBASE_SERVICE_ACCOUNT_JSON is not configured -- push notifications are disabled');
      return;
    }
    try {
      const credentials = JSON.parse(raw);
      this.app = initializeApp({ credential: cert(credentials) });
    } catch (error) {
      this.logger.error('Failed to initialize Firebase Admin SDK -- push notifications are disabled', error as Error);
    }
  }

  async registerToken(customerId: string, token: string, platform: DevicePlatform): Promise<{ success: true }> {
    await this.prisma.deviceToken.upsert({
      where: { token },
      create: { customerId, token, platform },
      // A token can legitimately change owners (shared device, or a logout/login as someone
      // else) -- always reassign the existing row rather than erroring on the unique constraint.
      update: { customerId, platform },
    });
    return { success: true };
  }

  async unregisterToken(token: string): Promise<{ success: true }> {
    await this.prisma.deviceToken.deleteMany({ where: { token } });
    return { success: true };
  }

  /** Sends to every device registered for this customer, silently pruning tokens FCM reports as
   * dead (app uninstalled, browser notification permission revoked) so the table stays current. */
  async sendToCustomer(customerId: string, payload: PushPayload): Promise<void> {
    if (!this.app) return;
    const tokens = await this.prisma.deviceToken.findMany({
      where: { customerId },
      select: { id: true, token: true },
    });
    if (tokens.length === 0) return;

    const response = await getMessaging(this.app).sendEachForMulticast({
      tokens: tokens.map((t) => t.token),
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
    });

    const deadTokenIds = response.responses
      .map((result: SendResponse, index: number) => (!result.success && isUnregisteredError(result.error) ? tokens[index].id : null))
      .filter((id): id is string => id !== null);
    if (deadTokenIds.length > 0) {
      await this.prisma.deviceToken.deleteMany({ where: { id: { in: deadTokenIds } } });
    }
  }
}

function isUnregisteredError(error: { code?: string } | undefined): boolean {
  return error?.code === 'messaging/registration-token-not-registered' || error?.code === 'messaging/invalid-registration-token';
}
