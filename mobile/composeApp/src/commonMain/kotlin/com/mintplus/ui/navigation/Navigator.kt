package com.mintplus.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember

class Navigator(startScreen: Screen) {
    private val backStack = mutableStateListOf(startScreen)

    val current: Screen get() = backStack.last()
    val canGoBack: Boolean get() = backStack.size > 1

    fun push(screen: Screen) {
        backStack.add(screen)
    }

    fun pop(): Boolean {
        if (!canGoBack) return false
        backStack.removeAt(backStack.lastIndex)
        return true
    }

    fun replaceAll(screen: Screen) {
        backStack.clear()
        backStack.add(screen)
    }

    /** Switches to a bottom-nav tab root, collapsing any deep stack built up under the old tab. */
    fun switchTab(screen: Screen) {
        replaceAll(screen)
    }
}

@Composable
fun rememberNavigator(startScreen: Screen): Navigator = remember { Navigator(startScreen) }
