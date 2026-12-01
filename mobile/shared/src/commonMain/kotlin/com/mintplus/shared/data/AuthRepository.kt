package com.mintplus.shared.data

import com.mintplus.shared.network.AuthApi
import com.mintplus.shared.network.PushApi
import com.mintplus.shared.network.dto.AuthTokensResponse
import com.mintplus.shared.network.dto.LoginRequest
import com.mintplus.shared.network.dto.RequestOtpRequest
import com.mintplus.shared.network.dto.RequestOtpResponse
import com.mintplus.shared.network.dto.ResetPasswordRequest
import com.mintplus.shared.network.dto.SignupRequest
import com.mintplus.shared.network.dto.SignupResponse
import com.mintplus.shared.network.dto.VerifyOtpRequest
import com.mintplus.shared.push.PushTokenProvider
import com.mintplus.shared.push.syncPushToken
import io.ktor.client.HttpClient
import io.ktor.client.plugins.auth.clearAuthTokens

class AuthRepository(
    private val authApi: AuthApi,
    private val sessionStore: SessionStore,
    private val cartRepository: CartRepository,
    private val httpClient: HttpClient,
    private val pushApi: PushApi,
    private val pushTokenProvider: PushTokenProvider,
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
        registerPushToken()
        return response
    }

    suspend fun login(email: String, password: String): AuthTokensResponse {
        val response = authApi.login(LoginRequest(email, password))
        sessionStore.saveTokens(response.accessToken, response.refreshToken, response.customer.id)
        httpClient.clearAuthTokens()
        registerPushToken()
        return response
    }

    suspend fun logout() {
        val token = runCatching { pushTokenProvider.currentToken() }.getOrNull()
        runCatching { authApi.logout() }
        if (token != null) runCatching { pushApi.unregister(token) }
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
        registerPushToken()
        return response
    }

    // Covers a device that already had a push token (from before this sign-in) needing it
    // associated with the account that just signed in -- FCM's onNewToken won't fire again for an
    // unchanged token, so this is the only place that catches that case.
    private suspend fun registerPushToken() {
        val token = runCatching { pushTokenProvider.currentToken() }.getOrNull()
        syncPushToken(pushApi, sessionStore, token, pushTokenProvider.platform)
    }
}
