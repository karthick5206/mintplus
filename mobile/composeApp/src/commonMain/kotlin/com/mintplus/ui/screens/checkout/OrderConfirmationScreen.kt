package com.mintplus.ui.screens.checkout

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.SecondaryButton
import com.mintplus.ui.theme.LocalMintExtendedColors
import com.mintplus.ui.theme.MintSpacing

@Composable
fun OrderConfirmationScreen(orderId: String, onViewOrder: (String) -> Unit = {}, onContinueShopping: () -> Unit) {
    val success = LocalMintExtendedColors.current.success
    Column(
        modifier = Modifier.fillMaxSize().padding(MintSpacing.lg),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            modifier = Modifier
                .size(96.dp)
                .clip(CircleShape)
                .background(success.copy(alpha = 0.15f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = Icons.Filled.CheckCircle,
                contentDescription = null,
                tint = success,
                modifier = Modifier.size(56.dp),
            )
        }
        Text(
            "Order placed!",
            style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.Bold),
            modifier = Modifier.padding(top = MintSpacing.lg),
        )
        Text(
            "Your order #${orderId.take(8)} has been placed and will be paid for on delivery.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(top = MintSpacing.sm, bottom = MintSpacing.lg),
        )
        PrimaryButton(text = "View order", onClick = { onViewOrder(orderId) })
        SecondaryButton(
            text = "Continue shopping",
            modifier = Modifier.padding(top = MintSpacing.sm),
            onClick = onContinueShopping,
        )
    }
}
