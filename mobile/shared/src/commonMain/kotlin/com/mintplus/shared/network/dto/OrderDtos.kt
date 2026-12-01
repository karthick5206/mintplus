package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class OrderItemInputDto(val productId: String, val quantity: Int)

@Serializable
data class CreateOrderRequest(
    val items: List<OrderItemInputDto>,
    val addressId: String,
    val paymentMode: String,
    val couponCode: String? = null,
)

@Serializable
data class UpdateOrderStatusRequest(
    val paymentStatus: String? = null,
    val orderStatus: String? = null,
)

@Serializable
data class PreviewOrderRequest(
    val items: List<OrderItemInputDto>,
    val couponCode: String? = null,
)

@Serializable
data class OrderPreviewCouponDto(
    val code: String,
    val name: String,
    val offerAmount: Double,
)

// Mirrors create()'s totals math server-side (discount applied to taxable value, GST recalculated
// on the reduced base) so checkout can show exactly what will be charged before placing the order.
@Serializable
data class OrderPreviewDto(
    val subtotal: Double,
    val taxableTotal: Double,
    val gstTotal: Double,
    val deliveryTotal: Double,
    val orderAmount: Double,
    val coupon: OrderPreviewCouponDto? = null,
)

@Serializable
data class OrderItemDto(
    val id: String,
    val productId: String,
    val productName: String,
    val productLogo: String? = null,
    val cgst: Double = 0.0,
    val sgst: Double = 0.0,
    val igst: Double = 0.0,
    val units: String? = null,
    val quantity: Int,
    val price: Double,
    val mrp: Double,
    val offerAmount: Double = 0.0,
    val deliveryCost: Double = 0.0,
)

@Serializable
data class PaymentSessionDto(val cashfreeOrderId: String, val cashfreeToken: String)

// No payment gateway involved -- a static UPI deep link/QR against the merchant's own VPA.
// Fully derived from the order's id and amount, so it's safe to regenerate at any time (e.g. via
// OrdersApi.upiPayment) rather than needing to be persisted.
@Serializable
data class UpiPaymentDto(val link: String, val qrCodeDataUrl: String, val vpa: String, val payeeName: String)

// Response of OrdersApi.previewUpi -- same totals as OrderPreviewDto, plus a UPI link/QR the
// customer can pay against before anything is created. No order exists yet at this point.
@Serializable
data class UpiPreviewDto(
    val subtotal: Double,
    val taxableTotal: Double,
    val gstTotal: Double,
    val deliveryTotal: Double,
    val orderAmount: Double,
    val coupon: OrderPreviewCouponDto? = null,
    val upiPayment: UpiPaymentDto,
)

@Serializable
data class InvoiceLinkDto(val url: String)

@Serializable
data class VendorOrderDto(
    val id: String,
    val vendorId: String,
    val vendorName: String? = null,
    val status: String,
    val items: List<OrderItemDto> = emptyList(),
)

@Serializable
data class OrderDto(
    val id: String,
    val addressId: String,
    val paymentMode: String,
    val orderAmount: Double,
    val gstTotal: Double,
    val deliveryTotal: Double,
    val showGst: Boolean,
    val showDelivery: Boolean,
    val rewardsUsed: Double = 0.0,
    val couponAmount: Double = 0.0,
    val paymentStatus: String,
    val orderStatus: String,
    val invoiceUrl: String? = null,
    val cancelReason: String? = null,
    val cancelledAt: String? = null,
    val createdAt: String,
    val items: List<OrderItemDto> = emptyList(),
    val vendorOrders: List<VendorOrderDto> = emptyList(),
    val payment: PaymentSessionDto? = null,
    val upiPayment: UpiPaymentDto? = null,
)
