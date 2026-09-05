package com.mintplus.ui

import androidx.compose.ui.window.ComposeUIViewController
import com.mintplus.shared.di.initKoin
import com.mintplus.ui.di.uiModule
import platform.UIKit.UIViewController

private var koinStarted = false

fun MainViewController(): UIViewController {
    if (!koinStarted) {
        initKoin { modules(uiModule) }
        initImageLoader()
        koinStarted = true
    }
    return ComposeUIViewController { App() }
}
