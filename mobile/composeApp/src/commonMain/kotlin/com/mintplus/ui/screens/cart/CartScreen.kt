package com.mintplus.ui.screens.cart

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.LocalOffer
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.mintplus.shared.domain.CartLineItem
import com.mintplus.shared.domain.CartSummary
import com.mintplus.shared.viewmodel.CartViewModel
import com.mintplus.ui.components.rememberShowGst
import com.mintplus.ui.components.AddToCartControl
import com.mintplus.ui.components.EmptyState
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.formatRupees
import com.mintplus.ui.components.MinOrderWarning
import com.mintplus.ui.theme.LocalMintExtendedColors
import org.koin.compose.viewmodel.koinViewModel

/** Per-unit price including GST, matching what the product card showed. */
private val CartLineItem.unitPriceWithTax: Double get() = price * (1 + (cgst + sgst + igst) / 100)

/** Saving against MRP (MRP is tax-inclusive), only where the item is actually below MRP. */
private val CartLineItem.lineSaving: Double get() = ((mrp - unitPriceWithTax) * quantity).coerceAtLeast(0.0)

private val CartSummary.totalSaving: Double get() = items.sumOf { it.lineSaving }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CartScreen(
    onBack: () -> Unit,
    onCheckout: () -> Unit,
    onBrowseProducts: () -> Unit,
    viewModel: CartViewModel = koinViewModel(),
) {
    val cart by viewModel.cartSummary.collectAsState()
    val showGst = rememberShowGst()

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Column {
                TopAppBar(
                    title = {
                        Column {
                            Text("My cart", style = MaterialTheme.typography.titleLarge)
                            if (cart.items.isNotEmpty()) {
                                Text(
                                    "${cart.itemCount} item${if (cart.itemCount == 1) "" else "s"}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    },
                    navigationIcon = {
                        IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                    },
                    actions = {
                        if (cart.items.isNotEmpty()) {
                            TextButton(onClick = onBrowseProducts) { Text("+ Add items", fontWeight = FontWeight.Bold) }
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface),
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            }
        },
        bottomBar = {
            if (cart.items.isNotEmpty()) {
                CheckoutBar(
                    total = cart.grandTotal,
                    showGst = showGst,
                    deliveryAtCheckout = cart.hasDeliveryAtCheckout,
                    // A seller below its minimum order blocks checkout until more is added.
                    enabled = cart.minOrderShortfalls.isEmpty(),
                    onCheckout = onCheckout,
                )
            }
        },
    ) { padding ->
        if (cart.items.isEmpty()) {
            EmptyState(
                icon = Icons.Outlined.ShoppingCart,
                title = "Your cart is empty",
                message = "Fresh bakes, oils, pulses and daily essentials are a tap away.",
                actionLabel = "Start shopping",
                onAction = onBrowseProducts,
                modifier = Modifier.padding(padding),
            )
        } else {
            LazyColumn(
                modifier = Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                cart.minOrderShortfalls.forEach { s ->
                    item { MinOrderWarning(s.vendorName, s.minOrderAmount, s.amountShort) }
                }
                if (cart.totalSaving >= 1) {
                    item { SavingsBanner(cart.totalSaving) }
                }
                items(cart.items, key = { it.productId }) { item ->
                    CartItemRow(
                        item = item,
                        onIncrement = { viewModel.incrementQuantity(item.productId, item.quantity) },
                        onDecrement = { viewModel.decrementQuantity(item.productId, item.quantity) },
                        onRemove = { viewModel.remove(item.productId) },
                    )
                }
                item { BillSummary(cart, showGst) }
            }
        }
    }
}

@Composable
private fun SavingsBanner(saving: Double) {
    val extended = LocalMintExtendedColors.current
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .clip(MaterialTheme.shapes.small)
            .background(extended.successContainer)
            .padding(horizontal = 14.dp, vertical = 10.dp),
    ) {
        Icon(Icons.Outlined.LocalOffer, contentDescription = null, tint = extended.success, modifier = Modifier.size(18.dp))
        Text(
            "You're saving ${formatRupees(saving)} on MRP",
            style = MaterialTheme.typography.labelLarge,
            color = extended.success,
            modifier = Modifier.padding(start = 8.dp),
        )
    }
}

@Composable
private fun CartItemRow(
    item: CartLineItem,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
    onRemove: () -> Unit,
) {
    Surface(
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.Top) {
            Box(
                modifier = Modifier
                    .size(72.dp)
                    .clip(MaterialTheme.shapes.small)
                    .background(MaterialTheme.colorScheme.surfaceContainerLow),
            ) {
                NetworkImage(url = item.productLogo, contentDescription = item.productName, modifier = Modifier.size(72.dp).padding(6.dp))
            }

            Column(modifier = Modifier.weight(1f).padding(horizontal = 12.dp)) {
                Text(item.productName, style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                item.units?.takeIf { it.isNotBlank() }?.let {
                    Text(it, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 8.dp)) {
                    Text(
                        formatRupees(item.unitPriceWithTax * item.quantity),
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                    )
                    if (item.lineSaving >= 0.5) {
                        Text(
                            formatRupees(item.mrp * item.quantity),
                            style = MaterialTheme.typography.labelSmall,
                            textDecoration = TextDecoration.LineThrough,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(start = 6.dp),
                        )
                    }
                }
                if (item.deliveryCost > 0) {
                    Text(
                        "+ ${formatRupees(item.lineDelivery)} delivery",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Column(horizontalAlignment = Alignment.End) {
                IconButton(onClick = onRemove, modifier = Modifier.size(28.dp)) {
                    Icon(
                        Icons.Outlined.Close,
                        contentDescription = "Remove ${item.productName}",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(18.dp),
                    )
                }
                AddToCartControl(
                    quantity = item.quantity,
                    productName = item.productName,
                    onAdd = onIncrement,
                    onIncrement = onIncrement,
                    onDecrement = onDecrement,
                    modifier = Modifier.padding(top = 14.dp),
                )
            }
        }
    }
}

@Composable
private fun BillSummary(cart: CartSummary, showGst: Boolean) {
    val extended = LocalMintExtendedColors.current
    Surface(
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
        modifier = Modifier.padding(top = 4.dp),
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Bill details", style = MaterialTheme.typography.titleMedium)
            if (showGst) {
                BillRow("Item total (before GST)", formatRupees(cart.subtotal))
                BillRow("GST", formatRupees(cart.gstTotal))
            } else {
                // GST display is off: show the same final item prices as the list, no tax line.
                BillRow("Item total", formatRupees(cart.subtotal + cart.gstTotal))
            }
            if (cart.hasDeliveryAtCheckout) {
                // Seller delivery rules depend on the address, so the charge is shown at checkout.
                BillRow(
                    "Delivery",
                    if (cart.deliveryTotal > 0) "${formatRupees(cart.deliveryTotal)} + at checkout" else "At checkout",
                )
            } else if (cart.deliveryTotal > 0) {
                BillRow("Delivery", formatRupees(cart.deliveryTotal))
            } else {
                BillRow("Delivery", "FREE", valueColor = extended.success)
            }
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant, modifier = Modifier.padding(vertical = 4.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(
                    if (cart.hasDeliveryAtCheckout) "Total (before delivery)" else "To pay",
                    style = MaterialTheme.typography.titleMedium,
                )
                Text(formatRupees(cart.grandTotal), style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold))
            }
            Text(
                "Pay by cash or UPI when your order arrives.",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun BillRow(label: String, value: String, valueColor: Color = MaterialTheme.colorScheme.onSurface) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold), color = valueColor)
    }
}

/** Sticky bar: grand total on the left, checkout on the right. */
@Composable
private fun CheckoutBar(total: Double, showGst: Boolean, deliveryAtCheckout: Boolean, enabled: Boolean, onCheckout: () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 12.dp) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp),
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(formatRupees(total), style = MaterialTheme.typography.titleLarge)
                Text(if (deliveryAtCheckout) "Before delivery" else if (showGst) "Total incl. GST" else "Total", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            PrimaryButton(text = "Checkout", onClick = onCheckout, enabled = enabled, modifier = Modifier.weight(1.3f))
        }
    }
}

