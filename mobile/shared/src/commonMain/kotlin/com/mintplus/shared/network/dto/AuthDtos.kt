package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class SignupRequest(
    val mobile: String,
    val name: String,
    val email: String? = null,
    val gstin: String? = null,
    val referralCode: String? = null,
    val password: String? = null,
)

@Serializable
data class SignupResponse(val customerId: String, val mobile: String, val devOtp: String? = null)

@Serializable
data class RequestOtpRequest(val mobile: String, val purpose: String)

@Serializable
data class RequestOtpResponse(val mobile: String, val devOtp: String? = null)

@Serializable
data class VerifyOtpRequest(val mobile: String, val code: String, val purpose: String)

@Serializable
data class LoginRequest(val mobile: String, val password: String)

@Serializable
data class RefreshRequest(val refreshToken: String)

@Serializable
data class ResetPasswordRequest(val mobile: String, val code: String, val newPassword: String)

@Serializable
data class AuthTokensResponse(
    val accessToken: String,
    val refreshToken: String,
    val customer: CustomerDto,
)

@Serializable
data class CustomerDto(
    val id: String,
    val mobile: String,
    val email: String? = null,
    val name: String? = null,
    val profileImageUrl: String? = null,
    val referralCode: String,
    val referredByCode: String? = null,
    val rewardPoints: String,
    val gstin: String? = null,
    val isOtpVerified: Boolean,
)
