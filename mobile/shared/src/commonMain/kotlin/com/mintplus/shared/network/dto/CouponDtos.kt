package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class CheckCouponRequest(val code: String, val orderAmount: Double)

@Serializable
data class CouponResultDto(
    val couponId: String,
    val code: String,
    val name: String,
    val offerAmount: Double,
)

@Serializable
data class CouponSuggestionDto(
    val code: String,
    val name: String,
    val description: String? = null,
    val offerAmount: Double,
    val minAmount: Double,
    val discount: Double,
)
