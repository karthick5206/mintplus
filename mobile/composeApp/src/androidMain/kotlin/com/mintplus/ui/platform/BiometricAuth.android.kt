package com.mintplus.ui.platform

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity

private const val ALLOWED_AUTHENTICATORS = BIOMETRIC_WEAK or DEVICE_CREDENTIAL

@Composable
actual fun rememberBiometricAuthenticator(): (String, (BiometricResult) -> Unit) -> Unit {
    val context = LocalContext.current
    val activity = context as? FragmentActivity ?: return { _, onResult -> onResult(BiometricResult.NotAvailable) }

    return { title, onResult ->
        val canAuthenticate = BiometricManager.from(activity).canAuthenticate(ALLOWED_AUTHENTICATORS)
        if (canAuthenticate != BiometricManager.BIOMETRIC_SUCCESS) {
            onResult(BiometricResult.NotAvailable)
        } else {
            val prompt = BiometricPrompt(
                activity,
                ContextCompat.getMainExecutor(activity),
                object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        onResult(BiometricResult.Success)
                    }

                    override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                        val cancelled = errorCode == BiometricPrompt.ERROR_USER_CANCELED ||
                            errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON ||
                            errorCode == BiometricPrompt.ERROR_CANCELED
                        onResult(if (cancelled) BiometricResult.Cancelled else BiometricResult.Failed(errString.toString()))
                    }

                    // A single failed match (wrong finger) -- the system prompt stays open for
                    // another attempt on its own, so nothing needs reporting here yet.
                    override fun onAuthenticationFailed() = Unit
                },
            )
            val promptInfo = BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setAllowedAuthenticators(ALLOWED_AUTHENTICATORS)
                .build()
            prompt.authenticate(promptInfo)
        }
    }
}
