package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class CategoryDto(
    val id: String,
    val vendorId: String,
    val name: String,
    val imageUrl: String? = null,
    val productCount: Int = 0,
)

@Serializable
data class ProductDto(
    val id: String,
    val vendorId: String,
    val vendorName: String? = null,
    val categoryId: String,
    val name: String,
    val description: String? = null,
    val price: Double,
    val mrp: Double,
    val offerAmount: Double = 0.0,
    val cgst: Double = 0.0,
    val sgst: Double = 0.0,
    val igst: Double = 0.0,
    val deliveryCost: Double = 0.0,
    // Seller delivery rule wording from the server; null when the seller has no rule and the
    // per-product deliveryCost applies. deliveryNote is short (cards), deliveryInfo is the full rule.
    val deliveryNote: String? = null,
    val deliveryInfo: String? = null,
    // The seller's minimum order (customer-paid value of its items in the cart); null = none.
    val minOrderAmount: Double? = null,
    val units: String? = null,
    val logoUrl: String? = null,
    val imageUrls: List<String> = emptyList(),
    val isTopSelling: Boolean = false,
    val lowStock: Boolean = false,
    val averageRating: Double? = null,
    val reviewCount: Int = 0,
)

@Serializable
data class BannerDto(
    val id: String,
    val imageUrl: String,
    val title: String? = null,
    val sortOrder: Int = 0,
)

@Serializable
data class ProductPageDto(
    val items: List<ProductDto>,
    val page: Int,
    val limit: Int,
    val total: Int,
)

/** A seller's public shop profile (GET catalog/vendors). Every field past id/name is optional so
 * an older or partial backend response still parses. */
@Serializable
data class VendorDto(
    val id: String,
    val name: String,
    val slug: String? = null,
    val logoUrl: String? = null,
    val tagline: String? = null,
    val about: String? = null,
    val instagram: String? = null,
    val whatsapp: String? = null,
    val productCount: Int = 0,
)
