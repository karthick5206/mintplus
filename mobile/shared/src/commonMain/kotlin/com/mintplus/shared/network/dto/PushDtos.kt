package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class RegisterDeviceTokenRequest(val token: String, val platform: String)
