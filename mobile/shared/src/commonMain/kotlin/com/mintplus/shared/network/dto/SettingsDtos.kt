package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class AppVersionDto(val minVersion: String, val forceUpdate: Boolean)

@Serializable
data class ShopConfigDto(val showGst: Boolean, val showDelivery: Boolean)
