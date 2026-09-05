package com.mintplus.ui.screens.account

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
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
import com.mintplus.shared.network.dto.UpsertAddressRequest
import com.mintplus.shared.viewmodel.AddEditAddressViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.ScreenScaffoldColumn
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddEditAddressScreen(
    addressId: String?,
    onBack: () -> Unit,
    onSaved: () -> Unit,
    viewModel: AddEditAddressViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()
    var houseNo by remember { mutableStateOf("") }
    var addressLine by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var state by remember { mutableStateOf("") }
    var pincode by remember { mutableStateOf("") }
    var landmark by remember { mutableStateOf("") }

    LaunchedEffect(uiState.saved) {
        if (uiState.saved) onSaved()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (addressId == null) "Add address" else "Edit address") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        ScreenScaffoldColumn(modifier = Modifier.padding(padding)) {
            OutlinedTextField(value = houseNo, onValueChange = { houseNo = it }, label = { Text("House / flat no.") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = addressLine, onValueChange = { addressLine = it }, label = { Text("Address") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = landmark, onValueChange = { landmark = it }, label = { Text("Landmark") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("City") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = state, onValueChange = { state = it }, label = { Text("State") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = pincode, onValueChange = { pincode = it }, label = { Text("Pincode") }, modifier = Modifier.fillMaxWidth())

            uiState.errorMessage?.let { ErrorMessage(it) }

            PrimaryButton(
                text = "Save address",
                isLoading = uiState.isSaving,
                enabled = addressLine.isNotBlank(),
                onClick = {
                    viewModel.save(
                        UpsertAddressRequest(
                            houseNo = houseNo.ifBlank { null },
                            addressLine = addressLine,
                            city = city.ifBlank { null },
                            state = state.ifBlank { null },
                            pincode = pincode.ifBlank { null },
                            landmark = landmark.ifBlank { null },
                        ),
                        addressId,
                    )
                },
            )
        }
    }
}
