package com.mintplus.ui.screens.cart

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.RemoveShoppingCart
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.shared.domain.CartLineItem
import com.mintplus.shared.viewmodel.CartViewModel
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CartScreen(
    onBack: () -> Unit,
    onCheckout: () -> Unit,
    viewModel: CartViewModel = koinViewModel(),
) {
    val cart by viewModel.cartSummary.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Cart") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
        bottomBar = {
            if (cart.items.isNotEmpty()) {
                Surface(shadowElevation = 8.dp) {
                    Column(modifier = Modifier.padding(MintSpacing.md)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Total", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(
                                "₹${cart.grandTotal}",
                                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }
                        PrimaryButton(
                            text = "Proceed to checkout",
                            modifier = Modifier.padding(top = MintSpacing.sm),
                            onClick = onCheckout,
                        )
                    }
                }
            }
        },
    ) { padding ->
        if (cart.items.isEmpty()) {
            Box(modifier = Modifier.padding(padding).fillMaxSize(), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        Icons.Filled.RemoveShoppingCart,
                        contentDescription = null,
                        modifier = Modifier.size(56.dp),
                        tint = MaterialTheme.colorScheme.outline,
                    )
                    Text(
                        "Your cart is empty",
                        style = MaterialTheme.typography.bodyLarge,
                        modifier = Modifier.padding(top = MintSpacing.md),
                    )
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(MintSpacing.md),
                verticalArrangement = Arrangement.spacedBy(MintSpacing.sm),
            ) {
                items(cart.items, key = { it.productId }) { item ->
                    CartItemRow(
                        item = item,
                        onIncrement = { viewModel.incrementQuantity(item.productId, item.quantity) },
                        onDecrement = { viewModel.decrementQuantity(item.productId, item.quantity) },
                        onRemove = { viewModel.remove(item.productId) },
                    )
                }
            }
        }
    }
}

@Composable
private fun CartItemRow(
    item: CartLineItem,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
    onRemove: () -> Unit,
) {
    Card(
        shape = MaterialTheme.shapes.medium,
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
    ) {
        Row(modifier = Modifier.padding(MintSpacing.sm), verticalAlignment = Alignment.CenterVertically) {
            NetworkImage(
                url = item.productLogo,
                contentDescription = item.productName,
                modifier = Modifier.size(64.dp).clip(MaterialTheme.shapes.small),
            )

            Column(modifier = Modifier.weight(1f).padding(horizontal = MintSpacing.sm)) {
                Text(item.productName, style = MaterialTheme.typography.titleSmall, maxLines = 2)
                item.units?.let {
                    Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text(
                    "₹${item.lineTotal}",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(top = MintSpacing.xs),
                )
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                IconButton(onClick = onRemove, modifier = Modifier.size(28.dp)) {
                    Icon(Icons.Filled.Close, contentDescription = "Remove", modifier = Modifier.size(16.dp))
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .padding(top = MintSpacing.xs)
                        .clip(MaterialTheme.shapes.extraLarge)
                        .background(MaterialTheme.colorScheme.surfaceVariant),
                ) {
                    Text(
                        "−",
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.clickable(onClick = onDecrement).padding(horizontal = MintSpacing.sm, vertical = MintSpacing.xs),
                    )
                    Text("${item.quantity}", style = MaterialTheme.typography.titleSmall)
                    Text(
                        "+",
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.clickable(onClick = onIncrement).padding(horizontal = MintSpacing.sm, vertical = MintSpacing.xs),
                    )
                }
            }
        }
    }
}
