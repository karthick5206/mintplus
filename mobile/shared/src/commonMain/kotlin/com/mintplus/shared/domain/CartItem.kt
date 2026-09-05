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
) {
    val lineSubtotal: Double get() = price * quantity
    val lineTax: Double get() = lineSubtotal * (cgst + sgst + igst) / 100
    val lineDelivery: Double get() = deliveryCost * quantity
    val lineTotal: Double get() = lineSubtotal + lineTax + lineDelivery
}

data class CartSummary(
    val items: List<CartLineItem>,
) {
    val subtotal: Double get() = items.sumOf { it.lineSubtotal }
    val gstTotal: Double get() = items.sumOf { it.lineTax }
    val deliveryTotal: Double get() = items.sumOf { it.lineDelivery }
    val itemCount: Int get() = items.sumOf { it.quantity }
    val grandTotal: Double get() = subtotal + gstTotal + deliveryTotal
}
