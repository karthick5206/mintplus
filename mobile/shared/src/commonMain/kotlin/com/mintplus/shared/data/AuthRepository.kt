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
import io.ktor.client.HttpClient
import io.ktor.client.plugins.auth.clearAuthTokens

class AuthRepository(
    private val authApi: AuthApi,
    private val sessionStore: SessionStore,
    private val cartRepository: CartRepository,
    private val httpClient: HttpClient,
) {
    val isLoggedIn: Boolean get() = sessionStore.isLoggedIn

    suspend fun signup(
        email: String,
        name: String,
        mobile: String?,
        password: String?,
        referralCode: String?,
    ): SignupResponse = authApi.signup(SignupRequest(email, name, mobile, referralCode = referralCode, password = password))

    suspend fun requestOtp(email: String, purpose: String): RequestOtpResponse =
        authApi.requestOtp(RequestOtpRequest(email, purpose))

    suspend fun verifyOtp(email: String, code: String, purpose: String): AuthTokensResponse {
        val response = authApi.verifyOtp(VerifyOtpRequest(email, code, purpose))
        sessionStore.saveTokens(response.accessToken, response.refreshToken, response.customer.id)
        httpClient.clearAuthTokens()
        return response
    }

    suspend fun login(email: String, password: String): AuthTokensResponse {
        val response = authApi.login(LoginRequest(email, password))
        sessionStore.saveTokens(response.accessToken, response.refreshToken, response.customer.id)
        httpClient.clearAuthTokens()
        return response
    }

    suspend fun logout() {
        runCatching { authApi.logout() }
        sessionStore.clear()
        httpClient.clearAuthTokens()
        // The local cart table has no per-user scoping, so a stale cart would otherwise
        // carry over to whichever account logs in next on this device.
        cartRepository.clear()
    }

    suspend fun resetPassword(email: String, code: String, newPassword: String): AuthTokensResponse {
        val response = authApi.resetPassword(ResetPasswordRequest(email, code, newPassword))
        sessionStore.saveTokens(response.accessToken, response.refreshToken, response.customer.id)
        httpClient.clearAuthTokens()
        return response
    }
}
