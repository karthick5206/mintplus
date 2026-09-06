package com.mintplus.ui.screens.auth

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
fun SignupScreen(
    onOtpRequested: (email: String) -> Unit,
    onNavigateSignin: () -> Unit,
    viewModel: AuthViewModel = koinViewModel(),
) {
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var mobile by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var referralCode by remember { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsState()

    val isMobileValid = mobile.trim().length >= 7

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
            value = mobile,
            onValueChange = { mobile = it },
            label = "Mobile number",
            leadingIcon = Icons.Filled.Phone,
            keyboardType = KeyboardType.Phone,
        )
        MintTextField(
            value = password,
            onValueChange = { password = it },
            label = "Password",
            leadingIcon = Icons.Filled.Lock,
            visualTransformation = PasswordVisualTransformation(),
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
            enabled = name.isNotBlank() && isValidEmail(email) && isMobileValid && password.length >= 6,
            onClick = {
                viewModel.startSignup(
                    email = email,
                    name = name,
                    mobile = mobile,
                    password = password,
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
