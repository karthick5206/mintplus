package com.mintplus.ui.screens.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ShoppingBasket
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.network.SettingsApi
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.koinInject

/** Keep in sync with composeApp's android { defaultConfig { versionName } }. */
private const val APP_VERSION = "9.0"

@Composable
fun SplashScreen(onNavigateHome: () -> Unit, onNavigateSignin: () -> Unit, onForceUpdate: (String) -> Unit) {
    val sessionStore = koinInject<SessionStore>()
    val settingsApi = koinInject<SettingsApi>()

    LaunchedEffect(Unit) {
        // If the backend isn't reachable yet, proceed past splash rather than block forever.
        val forceUpdate = runCatching { settingsApi.getAppVersion(platform = "android", version = APP_VERSION) }.getOrNull()

        if (forceUpdate?.forceUpdate == true) {
            onForceUpdate(forceUpdate.minVersion)
        } else if (sessionStore.isLoggedIn) {
            onNavigateHome()
        } else {
            onNavigateSignin()
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(MaterialTheme.colorScheme.primary, MaterialTheme.colorScheme.secondary),
                ),
            ),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier
                    .size(88.dp)
                    .clip(CircleShape)
                    .background(Color.White.copy(alpha = 0.2f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Filled.ShoppingBasket, contentDescription = null, tint = Color.White, modifier = Modifier.size(44.dp))
            }
            Text(
                "MintPlus",
                style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.Bold),
                color = Color.White,
                modifier = Modifier.padding(top = MintSpacing.md),
            )
            Text(
                "Groceries, essentials & more, delivered fast",
                style = MaterialTheme.typography.bodyMedium,
                color = Color.White.copy(alpha = 0.85f),
                modifier = Modifier.padding(top = MintSpacing.xs),
            )
            CircularProgressIndicator(color = Color.White, modifier = Modifier.padding(top = MintSpacing.xl))
        }
    }
}
