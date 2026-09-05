package com.mintplus.ui.screens.home

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.CategoryDto
import com.mintplus.shared.viewmodel.HomeViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.HomeBannerCarousel
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.ProductCard
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onSearchClick: () -> Unit,
    onCartClick: () -> Unit,
    onCategoryClick: (CategoryDto) -> Unit,
    onProductClick: (String) -> Unit,
    onSeeAllCategories: () -> Unit,
    viewModel: HomeViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()

    Scaffold(
        topBar = {
            CenterAlignedTopAppBar(
                title = { Text("MintPlus") },
                actions = {
                    IconButton(onClick = onSearchClick) { Icon(Icons.Filled.Search, contentDescription = "Search") }
                    IconButton(onClick = onCartClick) { Icon(Icons.Filled.ShoppingCart, contentDescription = "Cart") }
                },
            )
        },
    ) { padding ->
        when {
            uiState.isLoading && uiState.categories.isEmpty() -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.categories.isEmpty() ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            else -> HomeContent(
                categories = uiState.categories,
                topSelling = uiState.topSelling,
                onCategoryClick = onCategoryClick,
                onProductClick = onProductClick,
                onSeeAllCategories = onSeeAllCategories,
                modifier = Modifier.padding(padding),
            )
        }
    }
}

@Composable
private fun HomeContent(
    categories: List<CategoryDto>,
    topSelling: List<com.mintplus.shared.network.dto.ProductDto>,
    onCategoryClick: (CategoryDto) -> Unit,
    onProductClick: (String) -> Unit,
    onSeeAllCategories: () -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(MintSpacing.md),
        horizontalArrangement = Arrangement.spacedBy(MintSpacing.sm),
        verticalArrangement = Arrangement.spacedBy(MintSpacing.sm),
    ) {
        item(span = { androidx.compose.foundation.lazy.grid.GridItemSpan(maxLineSpan) }) {
            Column {
                HomeBannerCarousel(modifier = Modifier.padding(bottom = MintSpacing.md))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Categories", style = MaterialTheme.typography.titleLarge)
                    TextButton(onClick = onSeeAllCategories) { Text("See all") }
                }
                CategoryRail(categories, onCategoryClick)
                Text(
                    "Top selling",
                    style = MaterialTheme.typography.titleLarge,
                    modifier = Modifier.padding(top = MintSpacing.md, bottom = MintSpacing.sm),
                )
            }
        }
        items(topSelling) { product ->
            ProductCard(product = product, onClick = { onProductClick(product.id) })
        }
    }
}

@Composable
private fun CategoryRail(categories: List<CategoryDto>, onCategoryClick: (CategoryDto) -> Unit) {
    LazyRow(
        contentPadding = PaddingValues(vertical = MintSpacing.sm),
        horizontalArrangement = Arrangement.spacedBy(MintSpacing.md),
    ) {
        items(categories) { category ->
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.clickable { onCategoryClick(category) },
            ) {
                NetworkImage(
                    url = category.imageUrl,
                    contentDescription = category.name,
                    modifier = Modifier.size(64.dp).clip(CircleShape),
                )
                Text(
                    text = category.name,
                    style = MaterialTheme.typography.labelMedium,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(top = MintSpacing.xs).size(width = 72.dp, height = 32.dp),
                )
            }
        }
    }
}
