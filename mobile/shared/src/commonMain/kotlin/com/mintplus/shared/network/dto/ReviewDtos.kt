package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class ReviewDto(
    val id: String,
    val productId: String,
    val rating: Int,
    val comment: String? = null,
    val customerName: String,
    val createdAt: String,
    val updatedAt: String,
)

@Serializable
data class ReviewSummaryDto(
    val averageRating: Double? = null,
    val reviewCount: Int = 0,
)

@Serializable
data class ReviewListDto(
    val items: List<ReviewDto>,
    val page: Int,
    val limit: Int,
    val total: Int,
    val summary: ReviewSummaryDto,
)

@Serializable
data class MyReviewDto(
    val canReview: Boolean,
    val review: ReviewDto? = null,
)

@Serializable
data class UpsertReviewRequest(
    val rating: Int,
    val comment: String? = null,
)
