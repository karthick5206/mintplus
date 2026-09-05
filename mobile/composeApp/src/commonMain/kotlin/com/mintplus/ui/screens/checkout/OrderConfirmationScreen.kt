package com.mintplus.ui.screens.checkout

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.theme.MintSpacing

@Composable
fun OrderConfirmationScreen(orderId: String, onContinueShopping: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().padding(MintSpacing.lg),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = androidx.compose.foundation.layout.Arrangement.Center,
    ) {
        Icon(
            imageVector = Icons.Filled.CheckCircle,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.primary,
            modifier = Modifier.padding(bottom = MintSpacing.md).size(72.dp),
        )
        Text("Order placed!", style = MaterialTheme.typography.headlineMedium)
        Text(
            "Your order #${orderId.take(8)} has been placed successfully.",
            style = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.padding(top = MintSpacing.sm, bottom = MintSpacing.lg),
        )
        PrimaryButton(text = "Continue shopping", onClick = onContinueShopping)
    }
}
