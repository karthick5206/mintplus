package com.mintplus.shared.network

import com.mintplus.shared.network.dto.MyReviewDto
import com.mintplus.shared.network.dto.ReviewDto
import com.mintplus.shared.network.dto.ReviewListDto
import com.mintplus.shared.network.dto.UpsertReviewRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.put
import io.ktor.client.request.setBody

class ReviewsApi(private val client: HttpClient) {
    suspend fun listForProduct(productId: String): ReviewListDto =
        client.get("reviews/$productId").bodyOrThrow()

    suspend fun getMine(productId: String): MyReviewDto =
        client.get("reviews/$productId/mine").bodyOrThrow()

    suspend fun upsert(productId: String, rating: Int, comment: String?): ReviewDto =
        client.put("reviews/$productId") { setBody(UpsertReviewRequest(rating, comment)) }.bodyOrThrow()

    suspend fun delete(productId: String) {
        client.delete("reviews/$productId")
    }
}
