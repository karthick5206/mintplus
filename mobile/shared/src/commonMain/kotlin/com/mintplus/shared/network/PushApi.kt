package com.mintplus.shared.network

import com.mintplus.shared.network.dto.RegisterDeviceTokenRequest
import com.mintplus.shared.network.dto.SuccessResponse
import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.post
import io.ktor.client.request.setBody

class PushApi(private val client: HttpClient) {
    suspend fun register(token: String, platform: String) {
        client.post("push/register") { setBody(RegisterDeviceTokenRequest(token, platform)) }.bodyOrThrow<SuccessResponse>()
    }

    // Token in the path, matching every other delete-by-id endpoint (wishlist, addresses, ...).
    suspend fun unregister(token: String) {
        client.delete("push/unregister/$token").bodyOrThrow<SuccessResponse>()
    }
}
