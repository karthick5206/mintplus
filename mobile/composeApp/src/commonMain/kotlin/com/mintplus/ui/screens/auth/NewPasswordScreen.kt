package com.mintplus.ui.screens.auth

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.PasswordVisualTransformation
import com.mintplus.shared.viewmodel.AuthViewModel
import com.mintplus.ui.components.AuthHeader
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.MintTextField
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.ScreenScaffoldColumn
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun NewPasswordScreen(
    code: String,
    onDone: () -> Unit,
    viewModel: AuthViewModel = koinViewModel(),
) {
    var password by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        AuthHeader(title = "Set a new password")

        MintTextField(
            value = password,
            onValueChange = { password = it },
            label = "New password",
            leadingIcon = Icons.Filled.Lock,
            visualTransformation = PasswordVisualTransformation(),
        )

        uiState.errorMessage?.let { ErrorMessage(it) }

        PrimaryButton(
            text = "Save password",
            isLoading = uiState.isLoading,
            enabled = password.length >= 6,
            onClick = { viewModel.resetPassword(code, password, onDone) },
        )
    }
}
