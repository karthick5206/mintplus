package com.mintplus.shared.push

/** Reads the current platform push token (FCM on Android; not wired for iOS in this session --
 * see the iOS actual). Kept as its own tiny seam (rather than folding into PushApi) since fetching
 * the token is a platform SDK call while sending it to the backend is a plain HTTP one. */
expect class PushTokenProvider() {
    val platform: String
    suspend fun currentToken(): String?
}
