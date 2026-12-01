package com.mintplus.ui.platform

import androidx.compose.runtime.Composable

/** Result of one biometric/device-credential authentication attempt. */
sealed interface BiometricResult {
    data object Success : BiometricResult
    data object Cancelled : BiometricResult
    data class Failed(val message: String) : BiometricResult
    // No enrolled fingerprint/face AND no device PIN/pattern either -- callers should treat this
    // like the lock doesn't apply (nothing to strand the user against) rather than as an error.
    data object NotAvailable : BiometricResult
}

/** Returns a function that shows the platform's native biometric/device-credential prompt
 * (Android BiometricPrompt with device-credential fallback / iOS Face ID or Touch ID with
 * passcode fallback), reporting the outcome via [BiometricResult]. */
@Composable
expect fun rememberBiometricAuthenticator(): (title: String, onResult: (BiometricResult) -> Unit) -> Unit
