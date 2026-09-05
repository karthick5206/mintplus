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
fun OtpScreen(
    mobile: String,
    purpose: String,
    onVerified: () -> Unit,
    onResetPasswordCodeEntered: (code: String) -> Unit = {},
    viewModel: AuthViewModel = koinViewModel(),
) {
    var code by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        Text("Verify your number", style = MaterialTheme.typography.headlineMedium)
        Text("Enter the 6-digit code sent to $mobile", style = MaterialTheme.typography.bodyMedium)

        uiState.devOtpHint?.let {
            Text(
                "Dev mode: OTP is $it (no SMS provider configured yet)",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.secondary,
            )
        }

        OutlinedTextField(
            value = code,
            onValueChange = { code = it.filter { ch -> ch.isDigit() }.take(6) },
            label = { Text("OTP code") },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            modifier = Modifier.fillMaxWidth(),
        )

        uiState.errorMessage?.let { ErrorMessage(it) }

        PrimaryButton(
            text = "Verify",
            isLoading = uiState.isLoading,
            enabled = code.length == 6,
            onClick = {
                if (purpose == "RESET_PASSWORD") {
                    onResetPasswordCodeEntered(code)
                } else {
                    viewModel.verifyOtp(code, purpose, onVerified)
                }
            },
        )
    }
}
