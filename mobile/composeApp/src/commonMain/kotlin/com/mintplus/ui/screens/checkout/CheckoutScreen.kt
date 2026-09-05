package com.mintplus.ui.screens.checkout

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.mintplus.shared.network.dto.AddressDto
import com.mintplus.shared.viewmodel.CheckoutViewModel
import com.mintplus.shared.viewmodel.PaymentMode
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CheckoutScreen(
    onBack: () -> Unit,
    onOrderPlaced: (String) -> Unit,
    viewModel: CheckoutViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()

    LaunchedEffect(uiState.placedOrder) {
        uiState.placedOrder?.let { onOrderPlaced(it.id) }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Checkout") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        Column(
            modifier = Modifier.padding(padding).fillMaxWidth().padding(MintSpacing.md),
            verticalArrangement = Arrangement.spacedBy(MintSpacing.md),
        ) {
            Text("Delivery address", style = MaterialTheme.typography.titleMedium)
            if (uiState.addresses.isEmpty()) {
                Text("No saved addresses yet.", style = MaterialTheme.typography.bodyMedium)
            } else {
                uiState.addresses.forEach { address ->
                    AddressOption(
                        address = address,
                        selected = uiState.selectedAddressId == address.id,
                        onSelect = { viewModel.selectAddress(address.id) },
                    )
                }
            }

            Text("Payment method", style = MaterialTheme.typography.titleMedium)
            PaymentOption(
                label = "Cash on delivery",
                selected = uiState.paymentMode == PaymentMode.COD,
                onSelect = { viewModel.setPaymentMode(PaymentMode.COD) },
            )
            PaymentOption(
                label = "Pay online",
                selected = uiState.paymentMode == PaymentMode.ONLINE,
                onSelect = { viewModel.setPaymentMode(PaymentMode.ONLINE) },
            )

            Text("Coupon", style = MaterialTheme.typography.titleMedium)
            Row(verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = uiState.couponCode,
                    onValueChange = { viewModel.setCouponCode(it) },
                    label = { Text("Coupon code") },
                    modifier = Modifier.weight(1f),
                )
                OutlinedButton(onClick = { viewModel.applyCoupon() }, modifier = Modifier.padding(start = MintSpacing.sm)) {
                    Text("Apply")
                }
            }
            uiState.appliedCoupon?.let {
                Text("${it.name} applied: -₹${it.offerAmount}", color = MaterialTheme.colorScheme.primary)
            }

            OrderSummaryCard(uiState)

            uiState.errorMessage?.let { ErrorMessage(it) }

            PrimaryButton(
                text = "Place order",
                isLoading = uiState.isPlacingOrder,
                enabled = uiState.selectedAddressId != null && uiState.cart.items.isNotEmpty(),
                onClick = { viewModel.placeOrder {} },
            )
        }
    }
}

@Composable
private fun AddressOption(address: AddressDto, selected: Boolean, onSelect: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().selectable(selected = selected, onClick = onSelect),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        RadioButton(selected = selected, onClick = onSelect)
        Column(modifier = Modifier.padding(start = MintSpacing.xs)) {
            Text(address.addressLine, style = MaterialTheme.typography.bodyMedium)
            Text(
                listOfNotNull(address.city, address.state, address.pincode).joinToString(", "),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun PaymentOption(label: String, selected: Boolean, onSelect: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().selectable(selected = selected, onClick = onSelect),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        RadioButton(selected = selected, onClick = onSelect)
        Text(label, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(start = MintSpacing.xs))
    }
}

@Composable
private fun OrderSummaryCard(uiState: com.mintplus.shared.viewmodel.CheckoutUiState) {
    Card {
        Column(modifier = Modifier.padding(MintSpacing.md), verticalArrangement = Arrangement.spacedBy(MintSpacing.xs)) {
            SummaryRow("Subtotal", uiState.cart.subtotal)
            SummaryRow("GST", uiState.cart.gstTotal)
            SummaryRow("Delivery", uiState.cart.deliveryTotal)
            if (uiState.couponAmount > 0) SummaryRow("Coupon discount", -uiState.couponAmount)
            SummaryRow("Total", uiState.grandTotal, emphasize = true)
        }
    }
}

@Composable
private fun SummaryRow(label: String, amount: Double, emphasize: Boolean = false) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        val style = if (emphasize) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium
        Text(label, style = style)
        Text("₹$amount", style = style)
    }
}
