package com.mintplus.ui.screens.auth

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.KeyboardType
import com.mintplus.shared.viewmodel.AuthViewModel
import com.mintplus.ui.components.AuthHeader
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.MintTextField
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.ScreenScaffoldColumn
import org.koin.compose.viewmodel.koinViewModel

@Composable
fun SignupScreen(
    onOtpRequested: (email: String) -> Unit,
    onNavigateSignin: () -> Unit,
    viewModel: AuthViewModel = koinViewModel(),
) {
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var referralCode by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    ScreenScaffoldColumn {
        AuthHeader(title = "Create your account", subtitle = "Join MintPlus for fresh groceries delivered fast")

        MintTextField(value = name, onValueChange = { name = it }, label = "Full name", leadingIcon = Icons.Filled.Person)
        MintTextField(
            value = email,
            onValueChange = { email = it },
            label = "Email",
            leadingIcon = Icons.Filled.Email,
            keyboardType = KeyboardType.Email,
        )
        MintTextField(
            value = referralCode,
            onValueChange = { referralCode = it },
            label = "Referral code (optional)",
            leadingIcon = Icons.Filled.CardGiftcard,
        )

        uiState.errorMessage?.let { ErrorMessage(it) }

        PrimaryButton(
            text = "Sign up",
            isLoading = uiState.isLoading,
            enabled = name.isNotBlank() && isValidEmail(email),
            onClick = {
                viewModel.startSignup(
                    email = email,
                    name = name,
                    mobile = null,
                    password = null,
                    referralCode = referralCode.ifBlank { null },
                )
                onOtpRequested(email)
            },
        )

        TextButton(onClick = onNavigateSignin) {
            Text("Already have an account? Sign in")
        }
    }
}
