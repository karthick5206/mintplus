package com.mintplus.shared.payment

import kotlinx.coroutines.delay

actual class PaymentLauncher {
    // TODO(Phase 8, on a Mac): replace with the real Cashfree iOS SDK once merchant credentials
    // are available. Mocked for now to mirror the Android side and the backend's mock gateway.
    actual suspend fun launchCheckout(params: PaymentSessionParams): PaymentResult {
        delay(1200)
        return PaymentResult.Success(referenceId = params.cashfreeOrderId)
    }
}
