package com.mintplus.ui.screens.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Pin
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.mintplus.shared.viewmodel.AuthViewModel
import com.mintplus.ui.components.AuthHeader
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.MintTextField
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.ScreenScaffoldColumn
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun OtpScreen(
    email: String,
    purpose: String,
    onVerified: () -> Unit,
    onResetPasswordCodeEntered: (code: String) -> Unit = {},
    viewModel: AuthViewModel = koinViewModel(),
) {
    var code by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        AuthHeader(title = "Verify your email", subtitle = "Enter the 6-digit code sent to $email")

        uiState.devOtpHint?.let {
            Text(
                "Dev mode: OTP is $it",
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onSecondaryContainer,
                modifier = Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .background(MaterialTheme.colorScheme.secondaryContainer)
                    .padding(horizontal = MintSpacing.sm, vertical = MintSpacing.xs),
            )
        }

        MintTextField(
            value = code,
            onValueChange = { code = it.filter { ch -> ch.isDigit() }.take(6) },
            label = "OTP code",
            leadingIcon = Icons.Filled.Pin,
            keyboardType = KeyboardType.Number,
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
