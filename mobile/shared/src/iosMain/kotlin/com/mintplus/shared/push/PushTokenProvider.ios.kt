package com.mintplus.shared.push

// APNs/FIRMessaging bridging isn't wired for iOS in this session (not build-verified from this
// Windows environment) -- returns null so syncPushToken() stays a safe no-op until that's built.
actual class PushTokenProvider {
    actual val platform: String = "IOS"

    actual suspend fun currentToken(): String? = null
}
