package com.mintplus.shared.network

import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.shared.network.dto.SuccessResponse
import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.post

class WishlistApi(private val client: HttpClient) {
    suspend fun list(): List<ProductDto> = client.get("wishlist").bodyOrThrow()

    suspend fun add(productId: String) {
        client.post("wishlist/$productId").bodyOrThrow<SuccessResponse>()
    }

    suspend fun remove(productId: String) {
        client.delete("wishlist/$productId").bodyOrThrow<SuccessResponse>()
    }
}
