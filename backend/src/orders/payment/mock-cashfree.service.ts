import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { PaymentGateway, PaymentSessionRequest, PaymentSessionResult } from './payment-gateway.interface.js';

/**
 * Stand-in for Cashfree's order-session API until real merchant credentials are
 * supplied. Swap this provider for a real Cashfree HTTP client behind the same
 * PaymentGateway interface -- nothing else in OrdersService needs to change.
 */
@Injectable()
export class MockCashfreeService implements PaymentGateway {
  private readonly logger = new Logger(MockCashfreeService.name);

  async createOrderSession(request: PaymentSessionRequest): Promise<PaymentSessionResult> {
    this.logger.warn(
      `Using MOCK Cashfree session for order ${request.orderId} (amount ${request.orderAmount}) -- no real payment gateway is configured yet`,
    );
    return {
      cashfreeOrderId: `mock_order_${randomUUID()}`,
      cashfreeToken: `mock_cftoken_${randomUUID()}`,
    };
  }
}
