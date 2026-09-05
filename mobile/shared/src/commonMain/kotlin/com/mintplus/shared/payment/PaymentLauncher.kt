package com.mintplus.shared.payment

/**
 * Cross-platform seam over the native Cashfree checkout SDK. This replaces the legacy Android
 * app's broadcast-intent hack (MainActivity.onActivityResult -> sendBroadcast ->
 * FinalCheckoutFragment's inner BroadcastReceiver), which had no iOS equivalent, with a plain
 * suspend call site usable identically from shared Compose UI code.
 *
 * The `actual` implementations are currently mocked (matching the backend's MockCashfreeService,
 * since no real Cashfree merchant credentials are configured yet). Swapping in the real Cashfree
 * Android/iOS SDK later only requires changing what happens inside launchCheckout -- callers
 * (CheckoutViewModel) do not need to change.
 */
expect class PaymentLauncher() {
    suspend fun launchCheckout(params: PaymentSessionParams): PaymentResult
}
