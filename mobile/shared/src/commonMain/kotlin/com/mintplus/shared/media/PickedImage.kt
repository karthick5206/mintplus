package com.mintplus.shared.media

/** An image picked from the device's gallery, read fully into memory client-side -- used for
 * optional photo attachments (e.g. Contact us) that get sent straight through as email
 * attachments and are never persisted server-side. */
data class PickedImage(val bytes: ByteArray, val filename: String, val mimeType: String)
