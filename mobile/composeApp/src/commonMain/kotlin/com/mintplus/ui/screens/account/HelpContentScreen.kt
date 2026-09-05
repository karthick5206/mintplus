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
    "About us" -> "MintPlus is your everyday essentials store, delivering groceries and household items to your door."
    "Contact us" -> "Need help? Reach us at support@mintplus.in or call our helpline during business hours."
    "Terms & conditions" -> "By using the MintPlus app you agree to our terms of service, covering orders, payments, cancellations and delivery."
    "Privacy policy" -> "We collect only the information needed to fulfil your orders and never share your data with third parties without consent."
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
