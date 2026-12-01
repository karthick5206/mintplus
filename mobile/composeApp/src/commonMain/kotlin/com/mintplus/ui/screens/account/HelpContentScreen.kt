package com.mintplus.ui.screens.account

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.foundation.layout.padding
import com.mintplus.ui.theme.MintSpacing

private fun contentFor(topic: String): String = when (topic) {
    "About us" -> """
        MintPlus is a multi-category marketplace connecting shoppers with trusted sellers -- groceries, household goods, and everyday essentials, all in one app.

        We handle the payments, tracking, invoicing, and support, so every order is dependable no matter which seller it comes from.

        Browse by category or search for what you need, and we'll take care of getting it to your door.
    """.trimIndent()

    "Terms & conditions" -> """
        By creating an account or placing an order on MintPlus, you agree to these terms.

        • Account: you're responsible for keeping your password confidential and for activity under your account.
        • Products & pricing: prices and applicable GST are shown at checkout; we'll contact you if a listing has an error.
        • Orders & payment: orders are currently fulfilled Cash on Delivery. A confirmation and tax invoice are emailed once an order is placed.
        • Cancellations: you can cancel an order before it ships, from the Orders section. See our Refund Policy for details.
        • Changes: we may update these terms from time to time; continued use means you accept the changes.
    """.trimIndent()

    "Privacy policy" -> """
        We collect only the information needed to run MintPlus: your name, email, mobile number, delivery addresses, and order history.

        This is used to create your account, verify your email via OTP, process and deliver orders, and send order-related emails (confirmations, status updates, invoices).

        We do not sell your personal information, and we don't send marketing emails without your consent. You can review your details or delete your account at any time from My Account.
    """.trimIndent()

    "Refund policy" -> """
        Cash on Delivery (COD) orders: no payment is collected until delivery, so if a COD order is cancelled before delivery, no refund is applicable since nothing was charged.

        Paid orders: if an order was paid online and is cancelled or can't be fulfilled, the full amount is refunded to the original payment method, typically within 5-7 business days.

        Damaged, incorrect, or missing items: contact us within 48 hours of delivery and we'll arrange a replacement or refund as appropriate.

        Cancelling an order and requesting a refund can be done from the Orders section of the app.
    """.trimIndent()

    else -> "Content coming soon."
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HelpContentScreen(topic: String, onBack: () -> Unit) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(topic) },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        Text(
            text = contentFor(topic),
            style = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()).padding(MintSpacing.md),
        )
    }
}
