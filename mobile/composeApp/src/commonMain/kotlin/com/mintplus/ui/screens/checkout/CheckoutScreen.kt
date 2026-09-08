package com.mintplus.ui.screens.checkout

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.AddressDto
import com.mintplus.shared.viewmodel.CheckoutViewModel
import com.mintplus.shared.viewmodel.PaymentMode
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.SectionHeader
import com.mintplus.ui.components.SelectableOptionCard
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CheckoutScreen(
    onBack: () -> Unit,
    onOrderPlaced: (String) -> Unit,
    onAddAddress: () -> Unit,
    viewModel: CheckoutViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()

    // Addresses are otherwise only fetched once when the ViewModel is first created, so an
    // address added just now (via onAddAddress below) wouldn't show up on returning here.
    LaunchedEffect(Unit) { viewModel.loadAddresses() }

    LaunchedEffect(uiState.placedOrder) {
        uiState.placedOrder?.let { onOrderPlaced(it.id) }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Checkout") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        Column(
            modifier = Modifier.padding(padding).fillMaxWidth().padding(MintSpacing.md),
            verticalArrangement = Arrangement.spacedBy(MintSpacing.md),
        ) {
            SectionHeader(title = "Delivery address")
            if (uiState.addresses.isEmpty()) {
                Text("No saved addresses yet.", style = MaterialTheme.typography.bodyMedium)
                TextButton(onClick = onAddAddress) { Text("+ Add delivery address") }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(MintSpacing.sm)) {
                    uiState.addresses.forEach { address ->
                        AddressOption(
                            address = address,
                            selected = uiState.selectedAddressId == address.id,
                            onSelect = { viewModel.selectAddress(address.id) },
                        )
                    }
                }
                TextButton(onClick = onAddAddress) { Text("+ Add another address") }
            }

            SectionHeader(title = "Payment method")
            Column(verticalArrangement = Arrangement.spacedBy(MintSpacing.sm)) {
                PaymentOption(
                    label = "Cash on delivery",
                    icon = Icons.Filled.LocalShipping,
                    selected = uiState.paymentMode == PaymentMode.COD,
                    onSelect = { viewModel.setPaymentMode(PaymentMode.COD) },
                )
                PaymentOption(
                    label = "Pay via UPI (GPay / PhonePe / Paytm)",
                    icon = Icons.Filled.AccountBalanceWallet,
                    selected = uiState.paymentMode == PaymentMode.UPI,
                    onSelect = { viewModel.setPaymentMode(PaymentMode.UPI) },
                )
            }
            if (uiState.paymentMode == PaymentMode.UPI) {
                Text(
                    "You'll get a QR code / UPI link to pay after placing the order. We'll confirm payment shortly after.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            SectionHeader(title = "Coupon")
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
            uiState.preview?.coupon?.let {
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
    SelectableOptionCard(selected = selected, onSelect = onSelect) {
        Column(modifier = Modifier.weight(1f)) {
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
private fun PaymentOption(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onSelect: () -> Unit,
) {
    SelectableOptionCard(selected = selected, onSelect = onSelect) {
        Icon(
            icon,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.primary,
            modifier = Modifier.padding(end = MintSpacing.sm),
        )
        Text(label, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
    }
}

@Composable
private fun OrderSummaryCard(uiState: com.mintplus.shared.viewmodel.CheckoutUiState) {
    Card(
        shape = MaterialTheme.shapes.medium,
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp, pressedElevation = 5.dp),
    ) {
        Column(modifier = Modifier.padding(MintSpacing.md), verticalArrangement = Arrangement.spacedBy(MintSpacing.xs)) {
            val preview = uiState.preview
            SummaryRow("Subtotal", preview?.subtotal ?: 0.0)
            if (uiState.couponAmount > 0) SummaryRow("Coupon discount", -uiState.couponAmount)
            SummaryRow("Taxable value", preview?.taxableTotal ?: 0.0)
            SummaryRow("GST", preview?.gstTotal ?: 0.0)
            SummaryRow("Delivery", preview?.deliveryTotal ?: 0.0)
            SummaryRow("Total", preview?.orderAmount ?: 0.0, emphasize = true)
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
