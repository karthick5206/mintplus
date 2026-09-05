package com.mintplus.shared.data

import com.mintplus.shared.network.AuthApi
import com.mintplus.shared.network.dto.AuthTokensResponse
import com.mintplus.shared.network.dto.LoginRequest
import com.mintplus.shared.network.dto.RequestOtpRequest
import com.mintplus.shared.network.dto.RequestOtpResponse
import com.mintplus.shared.network.dto.ResetPasswordRequest
import com.mintplus.shared.network.dto.SignupRequest
import com.mintplus.shared.network.dto.SignupResponse
import com.mintplus.shared.network.dto.VerifyOtpRequest

class AuthRepository(
    private val authApi: AuthApi,
    private val sessionStore: SessionStore,
) {
    val isLoggedIn: Boolean get() = sessionStore.isLoggedIn

    suspend fun signup(
        mobile: String,
        name: String,
        email: String?,
        password: String?,
        referralCode: String?,
    ): SignupResponse = authApi.signup(SignupRequest(mobile, name, email, referralCode = referralCode, password = password))

    suspend fun requestOtp(mobile: String, purpose: String): RequestOtpResponse =
        authApi.requestOtp(RequestOtpRequest(mobile, purpose))

    suspend fun verifyOtp(mobile: String, code: String, purpose: String): AuthTokensResponse {
        val response = authApi.verifyOtp(VerifyOtpRequest(mobile, code, purpose))
        sessionStore.saveTokens(response.accessToken, response.refreshToken, response.customer.id)
        return response
    }

    suspend fun login(mobile: String, password: String): AuthTokensResponse {
        val response = authApi.login(LoginRequest(mobile, password))
        sessionStore.saveTokens(response.accessToken, response.refreshToken, response.customer.id)
        return response
    }

    suspend fun logout() {
        runCatching { authApi.logout() }
        sessionStore.clear()
    }

    suspend fun resetPassword(mobile: String, code: String, newPassword: String): AuthTokensResponse {
        val response = authApi.resetPassword(ResetPasswordRequest(mobile, code, newPassword))
        sessionStore.saveTokens(response.accessToken, response.refreshToken, response.customer.id)
        return response
    }
}
