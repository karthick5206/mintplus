package com.mintplus.shared.payment

import kotlinx.coroutines.delay

actual class PaymentLauncher {
    // TODO(Phase 5): replace with the real Cashfree Android SDK (CFSession + CFCheckout),
    // launched via an ActivityResultLauncher, once real merchant credentials are available.
    // This mock mirrors the backend's MockCashfreeService so the checkout flow is fully
    // exercisable end-to-end (order creation -> "payment" -> order status update) today.
    actual suspend fun launchCheckout(params: PaymentSessionParams): PaymentResult {
        delay(1200)
        return PaymentResult.Success(referenceId = params.cashfreeOrderId)
    }
}
