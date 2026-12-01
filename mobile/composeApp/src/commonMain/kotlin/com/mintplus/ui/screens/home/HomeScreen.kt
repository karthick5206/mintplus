package com.mintplus.ui.screens.home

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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.CategoryDto
import com.mintplus.shared.viewmodel.HomeViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.HomeBannerCarousel
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.ProductCard
import com.mintplus.ui.components.SectionHeader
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
            TopAppBar(
                title = {
                    Column {
                        Text(
                            "MintPlus",
                            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.ExtraBold),
                            color = Color.White,
                        )
                        Text(
                            "Groceries, essentials & more, delivered fast",
                            style = MaterialTheme.typography.labelSmall,
                            color = Color.White.copy(alpha = 0.85f),
                        )
                    }
                },
                actions = {
                    IconButton(onClick = onCartClick) {
                        Icon(Icons.Filled.ShoppingCart, contentDescription = "Cart", tint = Color.White)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.primary),
            )
        },
    ) { padding ->
        when {
            uiState.isLoading && uiState.categories.isEmpty() -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.categories.isEmpty() ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            else -> HomeContent(
                banners = uiState.banners,
                categories = uiState.categories,
                topSelling = uiState.topSelling,
                onSearchClick = onSearchClick,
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
    banners: List<com.mintplus.shared.network.dto.BannerDto>,
    categories: List<CategoryDto>,
    topSelling: List<com.mintplus.shared.network.dto.ProductDto>,
    onSearchClick: () -> Unit,
    onCategoryClick: (CategoryDto) -> Unit,
    onProductClick: (String) -> Unit,
    onSeeAllCategories: () -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        modifier = modifier.fillMaxSize().background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(bottom = MintSpacing.md),
        horizontalArrangement = Arrangement.spacedBy(MintSpacing.sm),
        verticalArrangement = Arrangement.spacedBy(MintSpacing.sm),
    ) {
        item(span = { androidx.compose.foundation.lazy.grid.GridItemSpan(maxLineSpan) }) {
            Column {
                Surface(
                    onClick = onSearchClick,
                    shape = MaterialTheme.shapes.large,
                    color = MaterialTheme.colorScheme.surface,
                    shadowElevation = 2.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = MintSpacing.md)
                        .padding(top = MintSpacing.sm, bottom = MintSpacing.md),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(horizontal = MintSpacing.md, vertical = MintSpacing.sm + MintSpacing.xs),
                    ) {
                        Icon(
                            Icons.Filled.Search,
                            contentDescription = "Search",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(20.dp),
                        )
                        Text(
                            "Search products, brands & more",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(start = MintSpacing.sm),
                        )
                    }
                }

                HomeBannerCarousel(modifier = Modifier.padding(horizontal = MintSpacing.md, vertical = MintSpacing.xs), banners = banners)

                Column(modifier = Modifier.padding(horizontal = MintSpacing.md, vertical = MintSpacing.md)) {
                    SectionHeader(title = "Shop by category", actionLabel = "See all", onAction = onSeeAllCategories)
                    CategoryRail(categories, onCategoryClick)
                }

                TrustStrip()

                Column(modifier = Modifier.padding(horizontal = MintSpacing.md, vertical = MintSpacing.md)) {
                    SectionHeader(title = "Top selling", modifier = Modifier.padding(bottom = MintSpacing.sm))
                }
            }
        }
        items(topSelling) { product ->
            ProductCard(
                product = product,
                onClick = { onProductClick(product.id) },
                modifier = Modifier.padding(horizontal = MintSpacing.xs),
            )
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
                Box(
                    modifier = Modifier
                        .size(68.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.surfaceContainerLow),
                ) {
                    NetworkImage(
                        url = category.imageUrl,
                        contentDescription = category.name,
                        modifier = Modifier.size(68.dp).clip(CircleShape),
                    )
                }
                Text(
                    text = category.name,
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Medium),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(top = MintSpacing.xs).size(width = 76.dp, height = 32.dp),
                )
            }
        }
    }
}

private data class TrustItem(val emoji: String, val label: String)

private val TRUST_ITEMS = listOf(
    TrustItem("✅", "Quality checked"),
    TrustItem("🚚", "Fast delivery"),
    TrustItem("💵", "Pay on delivery"),
    TrustItem("🧾", "GST invoicing"),
)

@Composable
private fun TrustStrip() {
    Surface(color = MaterialTheme.colorScheme.surfaceContainerLow) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = MintSpacing.sm, vertical = MintSpacing.md),
            horizontalArrangement = Arrangement.SpaceEvenly,
        ) {
            TRUST_ITEMS.forEach { item ->
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(horizontal = MintSpacing.xs)) {
                    Text(item.emoji, style = MaterialTheme.typography.titleMedium)
                    Text(
                        item.label,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(top = 2.dp).size(width = 64.dp, height = 28.dp),
                    )
                }
            }
        }
    }
}
