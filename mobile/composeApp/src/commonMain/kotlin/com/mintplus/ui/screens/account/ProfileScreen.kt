package com.mintplus.ui.screens.account

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import com.mintplus.shared.viewmodel.ProfileViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.MintTextField
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.ScreenScaffoldColumn
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(onBack: () -> Unit, viewModel: ProfileViewModel = koinViewModel()) {
    val uiState by viewModel.uiState.collectAsState()
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    val focusManager = LocalFocusManager.current

    LaunchedEffect(uiState.customer) {
        uiState.customer?.let {
            name = it.name.orEmpty()
            email = it.email.orEmpty()
        }
    }
    LaunchedEffect(uiState.saved) {
        if (uiState.saved) {
            focusManager.clearFocus()
            viewModel.consumeSavedEvent()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Manage profile") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        ScreenScaffoldColumn(modifier = Modifier.padding(padding)) {
            MintTextField(value = name, onValueChange = { name = it }, label = "Full name", leadingIcon = Icons.Filled.Person)
            MintTextField(value = email, onValueChange = { email = it }, label = "Email", leadingIcon = Icons.Filled.Email)
            uiState.errorMessage?.let { ErrorMessage(it) }
            PrimaryButton(text = "Save changes", isLoading = uiState.isSaving, onClick = { viewModel.save(name, email.ifBlank { null }) })
        }
    }
}
