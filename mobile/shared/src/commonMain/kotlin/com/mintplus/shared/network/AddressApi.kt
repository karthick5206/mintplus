package com.mintplus.shared.network

import com.mintplus.shared.network.dto.AddressDto
import com.mintplus.shared.network.dto.SuccessResponse
import com.mintplus.shared.network.dto.UpsertAddressRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.setBody

class AddressApi(private val client: HttpClient) {
    suspend fun list(): List<AddressDto> = client.get("addresses").bodyOrThrow()

    suspend fun create(request: UpsertAddressRequest): AddressDto =
        client.post("addresses") { setBody(request) }.bodyOrThrow()

    suspend fun update(id: String, request: UpsertAddressRequest): AddressDto =
        client.patch("addresses/$id") { setBody(request) }.bodyOrThrow()

    suspend fun delete(id: String) {
        client.delete("addresses/$id").bodyOrThrow<SuccessResponse>()
    }
}
