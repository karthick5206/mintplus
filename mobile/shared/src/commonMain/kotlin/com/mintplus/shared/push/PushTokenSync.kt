package com.mintplus.shared.push

import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.network.PushApi

/** Registers (or re-registers) this device's push token against the signed-in customer.
 * Called from three places on Android: FCM's onNewToken callback, app cold-start (covers a token
 * that already existed before the customer signed in -- onNewToken won't fire again for it), and
 * right after a successful sign-in/sign-up (covers signing into a different account on a device
 * that already had a token registered to someone else). A no-op while signed out; the token is
 * simply picked up the next time one of those three moments occurs after sign-in. */
suspend fun syncPushToken(pushApi: PushApi, sessionStore: SessionStore, token: String?, platform: String) {
    if (token == null || !sessionStore.isLoggedIn) return
    runCatching { pushApi.register(token, platform) }
}
