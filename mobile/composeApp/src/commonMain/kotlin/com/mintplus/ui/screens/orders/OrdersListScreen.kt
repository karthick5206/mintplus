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
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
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
import com.mintplus.ui.components.ErrorMessage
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
        topBar = { TopAppBar(title = { Text("My orders") }) },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        when {
            uiState.isLoading && uiState.orders.isEmpty() -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.orders.isEmpty() ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            uiState.orders.isEmpty() -> Box(modifier = Modifier.padding(padding).fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("No orders yet", style = MaterialTheme.typography.bodyLarge)
            }
            else -> LazyColumn(
                modifier = Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(MintSpacing.md),
                verticalArrangement = Arrangement.spacedBy(MintSpacing.sm),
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
    Card(
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick),
        shape = MaterialTheme.shapes.medium,
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp, pressedElevation = 5.dp),
    ) {
        Column(modifier = Modifier.padding(MintSpacing.md)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Order #${order.id.take(8)}", style = MaterialTheme.typography.titleSmall)
                StatusBadge(order.orderStatus)
            }
            Text(
                "${order.items.size} item(s) · ₹${order.orderAmount}",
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
