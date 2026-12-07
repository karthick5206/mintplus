package com.mintplus.ui.screens.orders

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.BorderStroke
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ReceiptLong
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Surface
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.OrderDto
import com.mintplus.shared.viewmodel.OrdersListViewModel
import com.mintplus.ui.components.EmptyState
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.formatRupees
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.StatusBadge
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrdersListScreen(
    onOrderClick: (String) -> Unit,
    onNeedHelp: (String) -> Unit,
    onGoToCart: () -> Unit,
    onStartShopping: () -> Unit,
    viewModel: OrdersListViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    // Runs on first showing this screen AND every time the app is foregrounded while it's still
    // showing -- otherwise a status changed in the CRM while the customer had this screen open in
    // the background (or just left it sitting idle) would never appear without manually
    // navigating away and back to force a fresh composition.
    LifecycleResumeEffect(Unit) {
        viewModel.refresh()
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
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Column {
                TopAppBar(
                    title = { Text("My orders", style = MaterialTheme.typography.titleLarge) },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface),
                    // Tab root: App.kt's Scaffold already pads for the status bar.
                    windowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            }
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        when {
            uiState.isLoading && uiState.orders.isEmpty() -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.orders.isEmpty() ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            uiState.orders.isEmpty() -> EmptyState(
                icon = Icons.Outlined.ReceiptLong,
                title = "No orders yet",
                message = "When you place an order, you can track it and buy again from here.",
                actionLabel = "Start shopping",
                onAction = onStartShopping,
                modifier = Modifier.padding(padding),
            )
            else -> LazyColumn(
                modifier = Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(uiState.orders, key = { it.id }) { order ->
                    OrderRow(
                        order = order,
                        onClick = { onOrderClick(order.id) },
                        onNeedHelp = { onNeedHelp(order.id) },
                        onBuyAgain = { viewModel.buyAgain(order.id) },
                        isReordering = uiState.reorderingId == order.id,
                    )
                }
            }
        }
    }
}

@Composable
private fun OrderRow(
    order: OrderDto,
    onClick: () -> Unit,
    onNeedHelp: () -> Unit,
    onBuyAgain: () -> Unit,
    isReordering: Boolean,
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(modifier = Modifier.clickable(onClick = onClick).padding(MintSpacing.md)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Order #${order.id.take(8)}", style = MaterialTheme.typography.titleSmall)
                StatusBadge(order.orderStatus)
            }
            Text(
                "${order.items.size} item${if (order.items.size == 1) "" else "s"} · ${formatRupees(order.orderAmount)}",
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                modifier = Modifier.padding(top = MintSpacing.xs),
            )
            Text(
                order.createdAt.take(10),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 2.dp),
            )
            Row(
                modifier = Modifier.fillMaxWidth().padding(top = MintSpacing.sm),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(
                    if (isReordering) "Adding…" else "Buy again",
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.clickable(enabled = !isReordering, onClick = onBuyAgain),
                )
                Text(
                    "Need Help?",
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.clickable(onClick = onNeedHelp),
                )
            }
        }
    }
}
