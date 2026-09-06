package com.mintplus.ui.screens.account

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.AddressDto
import com.mintplus.shared.viewmodel.AddressListViewModel
import com.mintplus.ui.components.EmptyState
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddressListScreen(
    onBack: () -> Unit,
    onAddAddress: () -> Unit,
    onEditAddress: (String) -> Unit,
    viewModel: AddressListViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()

    // The list is otherwise only fetched once when the ViewModel is first created, so an address
    // added just now (or a different account switched into) wouldn't show up on returning here.
    LaunchedEffect(Unit) { viewModel.refresh() }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Shipping addresses") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
        floatingActionButton = {
            FloatingActionButton(onClick = onAddAddress) { Icon(Icons.Filled.Add, contentDescription = "Add address") }
        },
    ) { padding ->
        when {
            uiState.isLoading && uiState.addresses.isEmpty() -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.addresses.isEmpty() ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            uiState.addresses.isEmpty() -> EmptyState(
                icon = Icons.Filled.LocationOn,
                message = "No saved addresses yet",
                modifier = Modifier.padding(padding),
            )
            else -> LazyColumn(
                modifier = Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(MintSpacing.md),
                verticalArrangement = Arrangement.spacedBy(MintSpacing.sm),
            ) {
                items(uiState.addresses, key = { it.id }) { address ->
                    AddressRow(
                        address = address,
                        onClick = { onEditAddress(address.id) },
                        onDelete = { viewModel.delete(address.id) },
                    )
                }
            }
        }
    }
}

@Composable
private fun AddressRow(address: AddressDto, onClick: () -> Unit, onDelete: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick),
        shape = MaterialTheme.shapes.medium,
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp, pressedElevation = 5.dp),
    ) {
        Row(modifier = Modifier.padding(MintSpacing.md), verticalAlignment = Alignment.Top, horizontalArrangement = Arrangement.SpaceBetween) {
            Icon(
                Icons.Filled.LocationOn,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(20.dp).padding(top = 2.dp),
            )
            Column(modifier = Modifier.weight(1f).padding(start = MintSpacing.sm)) {
                Text(address.addressType, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                Text(address.addressLine, style = MaterialTheme.typography.bodyMedium)
                Text(
                    listOfNotNull(address.city, address.state, address.pincode).joinToString(", "),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            IconButton(onClick = onDelete) { Icon(Icons.Filled.Delete, contentDescription = "Delete") }
        }
    }
}
