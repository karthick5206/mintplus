package com.mintplus.ui.screens.product

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.mintplus.shared.viewmodel.ProductListViewModel
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.ProductCard
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

@Composable
fun SearchScreen(onProductClick: (String) -> Unit) {
    // See ProductDetailScreen for why this needs an explicit key: ProductListViewModel is also
    // used by ProductListScreen (keyed per category), so without a distinct key here Koin's
    // ViewModelStore could hand back a cached category's instance instead of a real search one.
    val viewModel: ProductListViewModel = koinViewModel(key = "product-list-search", parameters = { parametersOf(null) })
    val uiState by viewModel.uiState.collectAsState()
    var query by remember { mutableStateOf("") }

    LaunchedEffect(query) {
        kotlinx.coroutines.delay(300)
        viewModel.load(query.ifBlank { null })
    }

    androidx.compose.foundation.layout.Column(modifier = Modifier.fillMaxSize().padding(MintSpacing.md)) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            label = { Text("Search products") },
            modifier = Modifier.fillMaxWidth(),
        )

        when {
            uiState.isLoading && uiState.products.isEmpty() -> FullScreenLoading()
            query.isNotBlank() && uiState.products.isEmpty() && !uiState.isLoading ->
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text("No products found for \"$query\"", style = MaterialTheme.typography.bodyMedium)
                }
            else -> LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(vertical = MintSpacing.md),
                horizontalArrangement = Arrangement.spacedBy(MintSpacing.sm),
                verticalArrangement = Arrangement.spacedBy(MintSpacing.sm),
            ) {
                items(uiState.products) { product ->
                    ProductCard(product = product, onClick = { onProductClick(product.id) })
                }
            }
        }
    }
}
