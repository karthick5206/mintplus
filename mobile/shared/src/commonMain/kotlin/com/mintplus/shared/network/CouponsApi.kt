package com.mintplus.shared.network

import com.mintplus.shared.network.dto.CheckCouponRequest
import com.mintplus.shared.network.dto.CouponResultDto
import com.mintplus.shared.network.dto.CouponSuggestionDto
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.post
import io.ktor.client.request.setBody

class CouponsApi(private val client: HttpClient) {
    suspend fun check(code: String, orderAmount: Double): CouponResultDto =
        client.post("coupons/check") { setBody(CheckCouponRequest(code, orderAmount)) }.bodyOrThrow()

    suspend fun suggestions(orderAmount: Double): List<CouponSuggestionDto> =
        client.get("coupons/suggestions") { parameter("orderAmount", orderAmount) }.bodyOrThrow()
}
