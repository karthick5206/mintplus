package com.mintplus.shared.data

import com.mintplus.shared.network.SettingsApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * The shop-wide display flags set in the admin panel (Vendor "show GST"). When showGst is off the
 * app must not itemise GST anywhere: prices and totals stay the same final amounts the server
 * charges, just without a separate GST line. Starts hidden so a GST row never flashes before the
 * setting has loaded.
 */
class ShopConfigRepository(private val api: SettingsApi) {
    private val _showGst = MutableStateFlow(false)
    val showGst: StateFlow<Boolean> = _showGst.asStateFlow()

    suspend fun refresh() {
        runCatching { api.getShopConfig() }.onSuccess { _showGst.value = it.showGst }
    }
}
