package com.mintplus.ui.screens.orders

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.OrderDto
import com.mintplus.shared.network.dto.OrderItemDto
import com.mintplus.shared.viewmodel.OrderDetailViewModel
import com.mintplus.ui.components.formatRupees
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.SecondaryButton
import com.mintplus.ui.components.StatusBadge
import com.mintplus.ui.platform.rememberUrlOpener
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrderDetailScreen(orderId: String, onBack: () -> Unit, onNeedHelp: () -> Unit, onGoToCart: () -> Unit) {
    // See ProductDetailScreen for why this needs an explicit key: without one, Koin's
    // ViewModelStore would reuse a previously-viewed order's cached ViewModel/data here.
    val viewModel: OrderDetailViewModel = koinViewModel(key = "order-detail-$orderId", parameters = { parametersOf(orderId) })
    val uiState by viewModel.uiState.collectAsState()
    val openUrl = rememberUrlOpener()
    val snackbarHostState = remember { SnackbarHostState() }

    // Re-fetches whenever the app is foregrounded while this screen is showing, so a status
    // change made in the CRM while the customer had this exact order open shows up without them
    // needing to back out and re-enter the screen to force a fresh load.
    LifecycleResumeEffect(Unit) {
        viewModel.load()
        onPauseOrDispose { }
    }

    LaunchedEffect(uiState.reorderedToCart) {
        if (uiState.reorderedToCart) {
            viewModel.consumeReorderedToCartEvent()
            onGoToCart()
        }
    }

    LaunchedEffect(uiState.reorderMessage) {
        uiState.reorderMessage?.let { snackbarHostState.showSnackbar(it) }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Order #${orderId.take(8)}") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        when {
            uiState.isLoading && uiState.order == null -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.order == null ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            uiState.order != null -> {
                val order = uiState.order!!
                Column(
                    modifier = Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()).padding(MintSpacing.md),
                    verticalArrangement = Arrangement.spacedBy(MintSpacing.md),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        StatusBadge(order.orderStatus)
                        Text(order.paymentMode, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }

                    if (order.orderStatus == "CANCELLED") {
                        CancelledBanner(order)
                    }

                    if (order.vendorOrders.size > 1) {
                        Column(verticalArrangement = Arrangement.spacedBy(MintSpacing.md)) {
                            order.vendorOrders.forEach { vendorOrder ->
                                Column(verticalArrangement = Arrangement.spacedBy(MintSpacing.sm)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(
                                            "Sold by ${vendorOrder.vendorName ?: "Vendor"}",
                                            style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                        )
                                        StatusBadge(vendorOrder.status)
                                    }
                                    vendorOrder.items.forEach { item -> OrderItemRow(item) }
                                }
                            }
                        }
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(MintSpacing.sm)) {
                            order.items.forEach { item -> OrderItemRow(item) }
                        }
                    }

                    Card(shape = MaterialTheme.shapes.medium, elevation = CardDefaults.cardElevation(defaultElevation = 2.dp, pressedElevation = 5.dp)) {
                        Column(modifier = Modifier.padding(MintSpacing.md), verticalArrangement = Arrangement.spacedBy(MintSpacing.xs)) {
                            if (order.showGst) SummaryLine("GST", order.gstTotal)
                            SummaryLine("Delivery", order.deliveryTotal)
                            if (order.couponAmount > 0) SummaryLine("Coupon discount", -order.couponAmount)
                            HorizontalDivider(modifier = Modifier.padding(vertical = MintSpacing.xs))
                            SummaryLine("Total", order.orderAmount, emphasize = true)
                        }
                    }

                    if (uiState.errorMessage != null && uiState.order != null) {
                        ErrorMessage(uiState.errorMessage!!)
                    }

                    PrimaryButton(
                        text = if (uiState.isReordering) "Adding to cart…" else "Buy again",
                        isLoading = uiState.isReordering,
                        onClick = { viewModel.buyAgain() },
                    )

                    SecondaryButton(
                        text = if (uiState.isLoadingInvoice) "Opening invoice…" else "View / print invoice",
                        onClick = { viewModel.viewInvoice { url -> openUrl(url) } },
                    )

                    Text(
                        "Need Help?",
                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.fillMaxWidth().clickable(onClick = onNeedHelp),
                        textAlign = TextAlign.Center,
                    )
                }
            }
        }
    }
}

@Composable
private fun CancelledBanner(order: OrderDto) {
    val refundAmount = if (order.paymentStatus == "SUCCESS") order.orderAmount else 0.0
    Card(
        shape = MaterialTheme.shapes.medium,
        colors = androidx.compose.material3.CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer),
    ) {
        Column(modifier = Modifier.padding(MintSpacing.md), verticalArrangement = Arrangement.spacedBy(MintSpacing.xs)) {
            order.cancelReason?.let {
                Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onErrorContainer)
            }
            Text(
                "Refund amount: ${formatRupees(refundAmount)}" + if (refundAmount == 0.0) " (COD -- no refund applicable)" else "",
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onErrorContainer,
            )
        }
    }
}

@Composable
private fun OrderItemRow(item: OrderItemDto) {
    Card(shape = MaterialTheme.shapes.medium, elevation = CardDefaults.cardElevation(defaultElevation = 2.dp, pressedElevation = 5.dp)) {
        Row(modifier = Modifier.padding(MintSpacing.sm).fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            NetworkImage(
                url = item.productLogo,
                contentDescription = item.productName,
                modifier = Modifier.size(52.dp).clip(MaterialTheme.shapes.small),
            )
            Column(modifier = Modifier.weight(1f).padding(horizontal = MintSpacing.sm)) {
                Text(item.productName, style = MaterialTheme.typography.titleSmall, maxLines = 2)
                Text("Qty ${item.quantity}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Text(
                formatRupees(item.price * item.quantity),
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.primary,
            )
        }
    }
}

@Composable
private fun SummaryLine(label: String, amount: Double, emphasize: Boolean = false) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        val style = if (emphasize) MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold) else MaterialTheme.typography.bodyMedium
        Text(label, style = style)
        Text(formatRupees(amount), style = style)
    }
}
