package com.mintplus.shared.data

import com.russhwolf.settings.Settings

class SessionStore(private val settings: Settings) {
    var accessToken: String?
        get() = settings.getStringOrNull(KEY_ACCESS_TOKEN)
        set(value) = setOrRemove(KEY_ACCESS_TOKEN, value)

    var refreshToken: String?
        get() = settings.getStringOrNull(KEY_REFRESH_TOKEN)
        set(value) = setOrRemove(KEY_REFRESH_TOKEN, value)

    var customerId: String?
        get() = settings.getStringOrNull(KEY_CUSTOMER_ID)
        set(value) = setOrRemove(KEY_CUSTOMER_ID, value)

    val isLoggedIn: Boolean
        get() = accessToken != null

    fun saveTokens(accessToken: String, refreshToken: String, customerId: String) {
        this.accessToken = accessToken
        this.refreshToken = refreshToken
        this.customerId = customerId
    }

    fun clear() {
        settings.remove(KEY_ACCESS_TOKEN)
        settings.remove(KEY_REFRESH_TOKEN)
        settings.remove(KEY_CUSTOMER_ID)
    }

    private fun setOrRemove(key: String, value: String?) {
        if (value == null) settings.remove(key) else settings.putString(key, value)
    }

    private companion object {
        const val KEY_ACCESS_TOKEN = "access_token"
        const val KEY_REFRESH_TOKEN = "refresh_token"
        const val KEY_CUSTOMER_ID = "customer_id"
    }
}
