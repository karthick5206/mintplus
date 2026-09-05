package com.mintplus.ui

import coil3.ImageLoader
import coil3.SingletonImageLoader
import coil3.network.ktor3.KtorNetworkFetcherFactory

/**
 * Coil3's Ktor network fetcher is only auto-registered via JVM/Android's classic ServiceLoader
 * convention -- that doesn't reliably apply across every Compose Multiplatform target, so it's
 * registered explicitly here instead of relying on it.
 */
fun initImageLoader() {
    SingletonImageLoader.setSafe { context ->
        ImageLoader.Builder(context)
            .components { add(KtorNetworkFetcherFactory()) }
            .build()
    }
}
