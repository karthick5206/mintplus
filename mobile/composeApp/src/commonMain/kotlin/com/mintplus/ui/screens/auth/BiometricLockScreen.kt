package com.mintplus.ui.screens.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.platform.BiometricResult
import com.mintplus.ui.platform.rememberBiometricAuthenticator
import com.mintplus.ui.theme.MintSpacing

@Composable
fun BiometricLockScreen(onUnlocked: () -> Unit, onSignOut: () -> Unit) {
    val authenticate = rememberBiometricAuthenticator()
    var isAuthenticating by remember { mutableStateOf(true) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    fun tryAuthenticate() {
        isAuthenticating = true
        errorMessage = null
        authenticate("Unlock MintPlus") { result ->
            isAuthenticating = false
            when (result) {
                BiometricResult.Success -> onUnlocked()
                BiometricResult.Cancelled -> errorMessage = "Verification cancelled"
                is BiometricResult.Failed -> errorMessage = result.message
                // Nothing enrolled any more (biometrics + device PIN both removed since this was
                // turned on) -- don't strand the customer behind a lock they can never pass.
                BiometricResult.NotAvailable -> onUnlocked()
            }
        }
    }

    LaunchedEffect(Unit) { tryAuthenticate() }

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
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(MintSpacing.lg)) {
            Box(
                modifier = Modifier
                    .size(88.dp)
                    .clip(CircleShape)
                    .background(Color.White.copy(alpha = 0.2f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Filled.Fingerprint, contentDescription = null, tint = Color.White, modifier = Modifier.size(44.dp))
            }
            Text(
                "Unlock MintPlus",
                style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                color = Color.White,
                modifier = Modifier.padding(top = MintSpacing.md),
            )
            Text(
                "Verify it's you to continue",
                style = MaterialTheme.typography.bodyMedium,
                color = Color.White.copy(alpha = 0.85f),
                modifier = Modifier.padding(top = MintSpacing.xs),
            )
            errorMessage?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.bodySmall,
                    color = Color.White,
                    modifier = Modifier.padding(top = MintSpacing.md),
                )
            }
            if (!isAuthenticating) {
                PrimaryButton(
                    text = "Try again",
                    modifier = Modifier.padding(top = MintSpacing.lg),
                    onClick = { tryAuthenticate() },
                )
                TextButton(onClick = onSignOut, modifier = Modifier.padding(top = MintSpacing.xs)) {
                    Text("Sign in with a different account", color = Color.White)
                }
            }
        }
    }
}
