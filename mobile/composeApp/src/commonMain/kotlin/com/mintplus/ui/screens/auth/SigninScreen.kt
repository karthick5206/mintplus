package com.mintplus.ui.screens.auth

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import com.mintplus.shared.viewmodel.AuthViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.ScreenScaffoldColumn
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun SigninScreen(
    onOtpRequested: (email: String) -> Unit,
    onNavigateSignup: () -> Unit,
    onForgotPassword: () -> Unit,
    viewModel: AuthViewModel = koinViewModel(),
) {
    var email by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        Text("Welcome back", style = MaterialTheme.typography.headlineMedium)
        Text("Sign in with your email to continue", style = MaterialTheme.typography.bodyMedium)

        OutlinedTextField(
            value = email,
            onValueChange = { email = it },
            label = { Text("Email") },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            modifier = Modifier.fillMaxWidth(),
        )

        uiState.errorMessage?.let { ErrorMessage(it) }

        PrimaryButton(
            text = "Send OTP",
            isLoading = uiState.isLoading,
            enabled = isValidEmail(email),
            onClick = {
                viewModel.startLoginOtp(email)
                onOtpRequested(email)
            },
        )

        TextButton(onClick = onNavigateSignup) {
            Text("New here? Create an account")
        }
        TextButton(onClick = onForgotPassword) {
            Text("Forgot password?")
        }
    }
}

internal fun isValidEmail(value: String): Boolean {
    val at = value.indexOf('@')
    return at > 0 && value.indexOf('.', at) > at + 1 && value.length > at + 3
}
