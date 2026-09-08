package com.mintplus.ui.screens.checkout

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.mintplus.shared.viewmodel.OrderDetailViewModel
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.SecondaryButton
import com.mintplus.ui.platform.rememberUrlOpener
import com.mintplus.ui.theme.LocalMintExtendedColors
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

@Composable
fun OrderConfirmationScreen(orderId: String, onViewOrder: (String) -> Unit = {}, onContinueShopping: () -> Unit) {
    // Reuses OrderDetailViewModel (same key-per-id pattern as OrderDetailScreen) purely to learn
    // the payment mode and, for UPI, fetch the pay-now QR/link -- no separate ViewModel needed.
    val viewModel: OrderDetailViewModel = koinViewModel(key = "order-confirmation-$orderId", parameters = { parametersOf(orderId) })
    val uiState by viewModel.uiState.collectAsState()
    val openUrl = rememberUrlOpener()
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
            if (uiState.order?.paymentMode == "UPI") {
                "Your order #${orderId.take(8)} has been placed."
            } else {
                "Your order #${orderId.take(8)} has been placed and will be paid for on delivery."
            },
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(top = MintSpacing.sm, bottom = MintSpacing.lg),
        )

        if (uiState.order?.paymentMode == "UPI") {
            Card(
                shape = MaterialTheme.shapes.medium,
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                modifier = Modifier.fillMaxWidth().padding(bottom = MintSpacing.lg),
            ) {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(MintSpacing.md),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text("Complete your payment", style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold))
                    val upiPayment = uiState.upiPayment
                    if (upiPayment != null) {
                        PrimaryButton(
                            text = "Pay via UPI app",
                            modifier = Modifier.fillMaxWidth().padding(top = MintSpacing.sm),
                            onClick = { openUrl(upiPayment.link) },
                        )
                        Text(
                            "Opens GPay, PhonePe, Paytm or any UPI app on your phone",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(top = MintSpacing.xs),
                        )
                        Text(
                            "Paying to ${upiPayment.payeeName} · ${upiPayment.vpa}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(top = MintSpacing.sm),
                        )
                        Text(
                            "We'll confirm your payment shortly after it's received.",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(top = MintSpacing.xs),
                        )
                    } else {
                        Text(
                            "Loading payment details…",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(top = MintSpacing.sm),
                        )
                    }
                }
            }
        }

        PrimaryButton(text = "View order", onClick = { onViewOrder(orderId) })
        SecondaryButton(
            text = "Continue shopping",
            modifier = Modifier.padding(top = MintSpacing.sm),
            onClick = onContinueShopping,
        )
    }
}
