package com.mintplus.shared.network

import com.mintplus.shared.network.dto.AppVersionDto
import com.mintplus.shared.network.dto.ShopConfigDto
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.parameter

class SettingsApi(private val client: HttpClient) {
    suspend fun getAppVersion(platform: String, version: String): AppVersionDto =
        client.get("settings/app-version") {
            parameter("platform", platform)
            parameter("version", version)
        }.bodyOrThrow()

    suspend fun getShopConfig(): ShopConfigDto = client.get("settings/shop").bodyOrThrow()
}
