package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class AddressDto(
    val id: String,
    val customerId: String,
    val houseNo: String? = null,
    val addressLine: String,
    val city: String? = null,
    val district: String? = null,
    val state: String? = null,
    val country: String = "India",
    val pincode: String? = null,
    val landmark: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val addressType: String = "HOME",
    val isDefault: Boolean = false,
)

@Serializable
data class UpsertAddressRequest(
    val houseNo: String? = null,
    val addressLine: String,
    val city: String? = null,
    val district: String? = null,
    val state: String? = null,
    val pincode: String? = null,
    val landmark: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val addressType: String = "HOME",
    val isDefault: Boolean = false,
)
