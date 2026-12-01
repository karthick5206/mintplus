package com.mintplus.shared.network

import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.network.dto.AuthTokensResponse
import com.mintplus.shared.network.dto.RefreshRequest
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.auth.Auth
import io.ktor.client.plugins.auth.providers.BearerTokens
import io.ktor.client.plugins.auth.providers.bearer
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.plugins.logging.LogLevel
import io.ktor.client.plugins.logging.Logging
import io.ktor.client.request.headers
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.URLProtocol
import io.ktor.http.takeFrom
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

fun createMintHttpClient(sessionStore: SessionStore, baseUrl: String = defaultApiBaseUrl()): HttpClient {
    return HttpClient(createHttpClientEngine()) {
        expectSuccess = false

        // Without an explicit deadline, a stalled connection (flaky wifi, a dropped mobile
        // network) hangs forever with no error -- since the session is meant to be remembered
        // indefinitely, a request has to fail cleanly and stay retryable rather than leave the
        // UI stuck on a spinner. Failing here never clears the stored session (see refreshTokens
        // below); only a real 401 from the server does that.
        install(HttpTimeout) {
            requestTimeoutMillis = 20_000
            connectTimeoutMillis = 15_000
            socketTimeoutMillis = 20_000
        }

        install(ContentNegotiation) {
            json(
                Json {
                    ignoreUnknownKeys = true
                    isLenient = true
                    encodeDefaults = true
                },
            )
        }

        install(Logging) {
            level = LogLevel.INFO
        }

        install(Auth) {
            bearer {
                // Without this, Ktor only attaches the token *after* a 401 challenge that carries
                // a WWW-Authenticate header -- our NestJS guards return a plain 401 with no such
                // header, so the reactive flow never triggers and the token is never sent at all.
                sendWithoutRequest { true }
                loadTokens {
                    val access = sessionStore.accessToken ?: return@loadTokens null
                    val refresh = sessionStore.refreshToken ?: return@loadTokens null
                    BearerTokens(access, refresh)
                }
                refreshTokens {
                    val refresh = sessionStore.refreshToken ?: return@refreshTokens null
                    val httpResponse: HttpResponse =
                        client.post("auth/refresh") { setBody(RefreshRequest(refresh)) }
                    if (httpResponse.status != HttpStatusCode.OK) {
                        sessionStore.clear()
                        return@refreshTokens null
                    }
                    val response = httpResponse.body<AuthTokensResponse>()
                    sessionStore.accessToken = response.accessToken
                    sessionStore.refreshToken = response.refreshToken
                    BearerTokens(response.accessToken, response.refreshToken)
                }
            }
        }

        defaultRequest {
            url.takeFrom(baseUrl)
            url.protocol = if (baseUrl.startsWith("https")) URLProtocol.HTTPS else URLProtocol.HTTP
            headers { append(HttpHeaders.ContentType, "application/json") }
        }
    }
}
