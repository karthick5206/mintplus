package com.mintplus.ui.screens.product

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.mintplus.shared.domain.priceWithTax
import com.mintplus.shared.domain.taxRate
import com.mintplus.shared.viewmodel.ProductDetailViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductDetailScreen(
    productId: String,
    onBack: () -> Unit,
    onGoToCart: () -> Unit,
) {
    val viewModel: ProductDetailViewModel = koinViewModel(parameters = { parametersOf(productId) })
    val uiState by viewModel.uiState.collectAsState()
    var quantity by remember { mutableIntStateOf(1) }

    LaunchedEffect(uiState.addedToCart) {
        if (uiState.addedToCart) {
            viewModel.consumeAddedToCartEvent()
            onGoToCart()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(uiState.product?.name.orEmpty()) },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        when {
            uiState.isLoading && uiState.product == null -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.product == null ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            uiState.product != null -> {
                val product = uiState.product!!
                Column(
                    modifier = Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()),
                ) {
                    NetworkImage(
                        url = product.imageUrls.firstOrNull() ?: product.logoUrl,
                        contentDescription = product.name,
                        modifier = Modifier.fillMaxWidth().aspectRatio(1f),
                    )

                    Column(modifier = Modifier.padding(MintSpacing.md)) {
                        Text(product.name, style = MaterialTheme.typography.headlineSmall)
                        product.units?.let {
                            Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(top = MintSpacing.sm),
                        ) {
                            Text("₹${product.price}", style = MaterialTheme.typography.headlineSmall, color = MaterialTheme.colorScheme.primary)
                            if (product.mrp > product.price) {
                                Text(
                                    "₹${product.mrp}",
                                    style = MaterialTheme.typography.bodyLarge,
                                    textDecoration = TextDecoration.LineThrough,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(start = MintSpacing.sm),
                                )
                            }
                        }
                        if (product.taxRate > 0) {
                            Text(
                                "₹${product.priceWithTax} incl. GST (${product.taxRate}%)",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }

                        product.description?.let {
                            Text(it, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = MintSpacing.md))
                        }

                        QuantityStepper(
                            quantity = quantity,
                            onIncrement = { quantity++ },
                            onDecrement = { if (quantity > 1) quantity-- },
                            modifier = Modifier.padding(top = MintSpacing.lg),
                        )

                        PrimaryButton(
                            text = "Add to cart",
                            modifier = Modifier.padding(top = MintSpacing.md),
                            onClick = { viewModel.addToCart(quantity) },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun QuantityStepper(
    quantity: Int,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = modifier) {
        IconButton(onClick = onDecrement) { Text("-", style = MaterialTheme.typography.titleLarge) }
        Text("$quantity", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(horizontal = MintSpacing.sm))
        IconButton(onClick = onIncrement) { Text("+", style = MaterialTheme.typography.titleLarge) }
    }
}
