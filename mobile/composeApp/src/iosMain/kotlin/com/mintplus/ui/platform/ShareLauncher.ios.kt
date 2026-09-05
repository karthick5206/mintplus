package com.mintplus.ui.platform

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import platform.UIKit.UIActivityViewController
import platform.UIKit.UIApplication

@Composable
actual fun rememberShareTextLauncher(): (String) -> Unit {
    return remember {
        { text: String ->
            val activityController = UIActivityViewController(activityItems = listOf(text), applicationActivities = null)
            UIApplication.sharedApplication.keyWindow?.rootViewController
                ?.presentViewController(activityController, animated = true, completion = null)
        }
    }
}
