package com.mintplus.push

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build

/** Must match the `default_notification_channel_id` meta-data in AndroidManifest.xml (used
 * whenever a received message doesn't specify a channel of its own) and be created before API 26
 * will allow posting to it. */
object PushChannel {
    const val DEFAULT_CHANNEL_ID = "mintplus_default"

    fun ensureCreated(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val channel = NotificationChannel(
            DEFAULT_CHANNEL_ID,
            "General notifications",
            NotificationManager.IMPORTANCE_DEFAULT,
        ).apply { description = "Order updates and stock alerts" }
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
}
