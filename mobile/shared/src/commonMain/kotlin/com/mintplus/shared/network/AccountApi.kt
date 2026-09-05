package com.mintplus.shared.network

import com.mintplus.shared.network.dto.AccountMenuDto
import com.mintplus.shared.network.dto.CustomerDto
import com.mintplus.shared.network.dto.RewardsDto
import com.mintplus.shared.network.dto.UpdateProfileRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.patch
import io.ktor.client.request.setBody

class AccountApi(private val client: HttpClient) {
    suspend fun listMenus(): List<AccountMenuDto> = client.get("account/menus").bodyOrThrow()

    suspend fun me(): CustomerDto = client.get("account/me").bodyOrThrow()

    suspend fun updateProfile(request: UpdateProfileRequest): CustomerDto =
        client.patch("account/profile") { setBody(request) }.bodyOrThrow()

    suspend fun rewards(): RewardsDto = client.get("account/rewards").bodyOrThrow()
}
