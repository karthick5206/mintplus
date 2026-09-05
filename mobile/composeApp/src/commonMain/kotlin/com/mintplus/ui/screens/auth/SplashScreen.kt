package com.mintplus.ui.screens.auth

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.mintplus.shared.data.SessionStore
import kotlinx.coroutines.delay
import org.koin.compose.koinInject

@Composable
fun SplashScreen(onNavigateHome: () -> Unit, onNavigateSignin: () -> Unit) {
    val sessionStore = koinInject<SessionStore>()

    LaunchedEffect(Unit) {
        delay(400)
        if (sessionStore.isLoggedIn) onNavigateHome() else onNavigateSignin()
    }

    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("MintPlus", style = MaterialTheme.typography.displaySmall, color = MaterialTheme.colorScheme.primary)
            CircularProgressIndicator(modifier = Modifier.padding(top = 24.dp))
        }
    }
}
