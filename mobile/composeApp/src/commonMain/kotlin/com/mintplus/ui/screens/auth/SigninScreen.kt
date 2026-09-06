package com.mintplus.ui.screens.auth

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.TextButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import com.mintplus.shared.viewmodel.AuthViewModel
import com.mintplus.ui.components.AuthHeader
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.MintTextField
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.ScreenScaffoldColumn
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun SigninScreen(
    onLoggedIn: () -> Unit,
    onNavigateSignup: () -> Unit,
    onForgotPassword: () -> Unit,
    viewModel: AuthViewModel = koinViewModel(),
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        AuthHeader(title = "Welcome back", subtitle = "Sign in with your email to continue")

        MintTextField(
            value = email,
            onValueChange = { email = it },
            label = "Email",
            leadingIcon = Icons.Filled.Email,
            keyboardType = KeyboardType.Email,
        )

        MintTextField(
            value = password,
            onValueChange = { password = it },
            label = "Password",
            leadingIcon = Icons.Filled.Lock,
            visualTransformation = PasswordVisualTransformation(),
        )

        uiState.errorMessage?.let { ErrorMessage(it) }

        PrimaryButton(
            text = "Sign in",
            isLoading = uiState.isLoading,
            enabled = isValidEmail(email) && password.length >= 6,
            onClick = { viewModel.login(email, password, onLoggedIn) },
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
