package com.mintplus.ui.screens.auth

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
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
fun ForgotPasswordScreen(
    onOtpRequested: (email: String) -> Unit,
    viewModel: AuthViewModel = koinViewModel(),
) {
    var email by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        Text("Forgot your password?", style = MaterialTheme.typography.headlineMedium)
        Text("We'll send an OTP to your registered email.", style = MaterialTheme.typography.bodyMedium)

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
                viewModel.startForgotPassword(email)
                onOtpRequested(email)
            },
        )
    }
}
