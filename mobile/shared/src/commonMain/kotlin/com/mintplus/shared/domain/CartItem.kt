package com.mintplus.shared.domain

data class CartLineItem(
    val productId: String,
    val productName: String,
    val productLogo: String?,
    val price: Double,
    val mrp: Double,
    val quantity: Int,
    val cgst: Double,
    val sgst: Double,
    val igst: Double,
    val deliveryCost: Double,
    val units: String?,
    // Seller and its minimum order, when known this session (see CartRepository); null otherwise,
    // in which case the server still checks the minimum at checkout.
    val vendorId: String? = null,
    val vendorName: String? = null,
    val minOrderAmount: Double? = null,
) {
    val lineSubtotal: Double get() = price * quantity
    val lineTax: Double get() = lineSubtotal * (cgst + sgst + igst) / 100
    /** The seller has a delivery rule: its charge is known only at checkout (see CartRepository). */
    val deliveryAtCheckout: Boolean get() = deliveryCost < 0
    val lineDelivery: Double get() = if (deliveryAtCheckout) 0.0 else deliveryCost * quantity
    val lineTotal: Double get() = lineSubtotal + lineTax + lineDelivery

    companion object {
        const val DELIVERY_AT_CHECKOUT = -1.0
    }
}

data class CartSummary(
    val items: List<CartLineItem>,
) {
    val subtotal: Double get() = items.sumOf { it.lineSubtotal }
    val gstTotal: Double get() = items.sumOf { it.lineTax }
    val deliveryTotal: Double get() = items.sumOf { it.lineDelivery }
    val itemCount: Int get() = items.sumOf { it.quantity }
    val hasDeliveryAtCheckout: Boolean get() = items.any { it.deliveryAtCheckout }
    val grandTotal: Double get() = subtotal + gstTotal + deliveryTotal

    /** Sellers whose items here come to less than their minimum order (customer-paid value). */
    val minOrderShortfalls: List<CartMinOrderShortfall>
        get() = items.filter { it.vendorId != null && (it.minOrderAmount ?: 0.0) > 0.0 }
            .groupBy { it.vendorId!! }
            .mapNotNull { (_, lines) ->
                val min = lines.first().minOrderAmount!!
                val value = lines.sumOf { it.lineSubtotal + it.lineTax }
                if (value + 0.005 < min) CartMinOrderShortfall(lines.first().vendorName ?: "this seller", min, value) else null
            }
}

data class CartMinOrderShortfall(
    val vendorName: String,
    val minOrderAmount: Double,
    val itemsValue: Double,
) {
    val amountShort: Double get() = (minOrderAmount - itemsValue).coerceAtLeast(0.0)
}
