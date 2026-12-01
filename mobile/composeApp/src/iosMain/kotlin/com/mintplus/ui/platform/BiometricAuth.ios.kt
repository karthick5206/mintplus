package com.mintplus.ui.platform

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import kotlinx.cinterop.ExperimentalForeignApi
import platform.LocalAuthentication.LAContext
import platform.LocalAuthentication.LAErrorSystemCancel
import platform.LocalAuthentication.LAErrorUserCancel
import platform.LocalAuthentication.LAPolicyDeviceOwnerAuthentication
import platform.darwin.dispatch_async
import platform.darwin.dispatch_get_main_queue

// Note: not build-verified from this (Windows) development environment -- written to compile
// against Kotlin/Native's Apple-framework interop and mirror the Android behavior (biometrics
// with a device-passcode fallback), but should be sanity-checked on an actual Mac/iOS build.
@OptIn(ExperimentalForeignApi::class)
@Composable
actual fun rememberBiometricAuthenticator(): (String, (BiometricResult) -> Unit) -> Unit {
    return remember {
        { title, onResult ->
            val context = LAContext()
            if (!context.canEvaluatePolicy(LAPolicyDeviceOwnerAuthentication, error = null)) {
                onResult(BiometricResult.NotAvailable)
            } else {
                context.evaluatePolicy(
                    LAPolicyDeviceOwnerAuthentication,
                    localizedReason = title,
                ) { success, evaluateError ->
                    dispatch_async(dispatch_get_main_queue()) {
                        when {
                            success -> onResult(BiometricResult.Success)
                            evaluateError?.code == LAErrorUserCancel || evaluateError?.code == LAErrorSystemCancel ->
                                onResult(BiometricResult.Cancelled)
                            else -> onResult(BiometricResult.Failed(evaluateError?.localizedDescription ?: "Authentication failed"))
                        }
                    }
                }
            }
        }
    }
}
