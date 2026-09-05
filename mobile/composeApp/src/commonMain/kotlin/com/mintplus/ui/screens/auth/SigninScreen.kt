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
    onOtpRequested: (mobile: String) -> Unit,
    onNavigateSignup: () -> Unit,
    onForgotPassword: () -> Unit,
    viewModel: AuthViewModel = koinViewModel(),
) {
    var mobile by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        Text("Welcome back", style = MaterialTheme.typography.headlineMedium)
        Text("Sign in with your mobile number to continue", style = MaterialTheme.typography.bodyMedium)

        OutlinedTextField(
            value = mobile,
            onValueChange = { mobile = it.filter { ch -> ch.isDigit() }.take(10) },
            label = { Text("Mobile number") },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            modifier = Modifier.fillMaxWidth(),
        )

        uiState.errorMessage?.let { ErrorMessage(it) }

        PrimaryButton(
            text = "Send OTP",
            isLoading = uiState.isLoading,
            enabled = mobile.length == 10,
            onClick = {
                viewModel.startLoginOtp(mobile)
                onOtpRequested(mobile)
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
