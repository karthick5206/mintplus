package com.mintplus.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import com.mintplus.shared.data.ShopConfigRepository
import org.koin.compose.koinInject

/** Whether to itemise GST on bills, from the admin "show GST" setting (re-read on each screen). */
@Composable
fun rememberShowGst(): Boolean {
    val repo = koinInject<ShopConfigRepository>()
    LaunchedEffect(repo) { repo.refresh() }
    val showGst by repo.showGst.collectAsState()
    return showGst
}
