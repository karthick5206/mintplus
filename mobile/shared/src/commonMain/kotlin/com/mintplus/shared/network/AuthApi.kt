package com.mintplus.shared.network

import com.mintplus.shared.network.dto.AuthTokensResponse
import com.mintplus.shared.network.dto.LoginRequest
import com.mintplus.shared.network.dto.RequestOtpRequest
import com.mintplus.shared.network.dto.RequestOtpResponse
import com.mintplus.shared.network.dto.ResetPasswordRequest
import com.mintplus.shared.network.dto.SignupRequest
import com.mintplus.shared.network.dto.SignupResponse
import com.mintplus.shared.network.dto.VerifyOtpRequest
import io.ktor.client.HttpClient
import io.ktor.client.request.post
import io.ktor.client.request.setBody

class AuthApi(private val client: HttpClient) {
    suspend fun signup(request: SignupRequest): SignupResponse =
        client.post("auth/signup") { setBody(request) }.bodyOrThrow()

    suspend fun requestOtp(request: RequestOtpRequest): RequestOtpResponse =
        client.post("auth/otp/request") { setBody(request) }.bodyOrThrow()

    suspend fun verifyOtp(request: VerifyOtpRequest): AuthTokensResponse =
        client.post("auth/otp/verify") { setBody(request) }.bodyOrThrow()

    suspend fun login(request: LoginRequest): AuthTokensResponse =
        client.post("auth/login") { setBody(request) }.bodyOrThrow()

    suspend fun logout() {
        client.post("auth/logout")
    }

    suspend fun resetPassword(request: ResetPasswordRequest): AuthTokensResponse =
        client.post("auth/reset-password") { setBody(request) }.bodyOrThrow()
}
