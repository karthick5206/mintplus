package com.mintplus.shared.network

import io.ktor.client.call.body
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.isSuccess
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive

internal val errorJson = Json { ignoreUnknownKeys = true }

internal suspend inline fun <reified T> HttpResponse.bodyOrThrow(): T {
    if (!status.isSuccess()) {
        val message = runCatching {
            errorJson.decodeFromString(JsonObject.serializer(), bodyAsText())["message"]
                ?.jsonPrimitive
                ?.content
        }.getOrNull() ?: "Request failed with status ${status.value}"
        throw ApiException(message, status.value)
    }
    return body()
}
