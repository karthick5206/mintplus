package com.mintplus.shared.payment

data class PaymentSessionParams(
    val orderId: String,
    val cashfreeOrderId: String,
    val cashfreeToken: String,
    val orderAmount: Double,
    val customerPhone: String,
    val customerEmail: String?,
)

sealed interface PaymentResult {
    data class Success(val referenceId: String) : PaymentResult
    data class Failed(val reason: String) : PaymentResult
    data object Cancelled : PaymentResult
}
