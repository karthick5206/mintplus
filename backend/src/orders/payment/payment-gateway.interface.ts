export interface PaymentSessionRequest {
  orderId: string;
  orderAmount: number;
  customerPhone?: string;
  customerEmail: string;
}

export interface PaymentSessionResult {
  cashfreeOrderId: string;
  cashfreeToken: string;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface PaymentGateway {
  createOrderSession(request: PaymentSessionRequest): Promise<PaymentSessionResult>;
}
