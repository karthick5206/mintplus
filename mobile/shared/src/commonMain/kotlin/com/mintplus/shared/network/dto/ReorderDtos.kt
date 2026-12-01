package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class ReorderItemDto(
    val product: ProductDto,
    val quantity: Int,
)

@Serializable
data class ReorderResponseDto(
    val items: List<ReorderItemDto>,
    val unavailable: List<String> = emptyList(),
)
