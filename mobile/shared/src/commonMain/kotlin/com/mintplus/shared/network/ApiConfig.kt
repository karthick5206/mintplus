package com.mintplus.shared.network

/**
 * Default backend base URL per platform, for pointing at a NestJS backend running on the
 * developer's own machine during local development:
 *  - Android emulator's special loopback alias to the host machine is 10.0.2.2, not localhost.
 *  - iOS simulator shares the host's network stack, so localhost works directly.
 * A real deployment overrides this via BuildConfig/Info.plist once a server address exists.
 */
expect fun defaultApiBaseUrl(): String

/**
 * Resolves an image reference returned by the API to a loadable URL. Product/category seed data
 * stores full https:// URLs, but admin-uploaded images (banners, products) come back as
 * server-relative paths like "/uploads/products/x.webp" that need the API host prefixed.
 */
fun resolveImageUrl(path: String?, apiBaseUrl: String = defaultApiBaseUrl()): String? {
    if (path.isNullOrBlank()) return null
    if (path.startsWith("http://") || path.startsWith("https://")) return path
    val assetBaseUrl = apiBaseUrl.trimEnd('/').removeSuffix("/api")
    return "$assetBaseUrl$path"
}
