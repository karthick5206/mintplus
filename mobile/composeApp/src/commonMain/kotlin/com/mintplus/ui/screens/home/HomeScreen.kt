package com.mintplus.ui.screens.home

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.LocalShipping
import androidx.compose.material.icons.outlined.Payments
import androidx.compose.material.icons.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.Verified
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.BannerDto
import com.mintplus.shared.network.dto.CategoryDto
import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.shared.network.dto.VendorDto
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import com.mintplus.shared.viewmodel.HomeViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.HomeBannerCarousel
import com.mintplus.ui.components.MintLogo
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.ProductCard
import com.mintplus.ui.components.SectionHeader
import org.koin.compose.viewmodel.koinViewModel

private val GridGutter = 12.dp

@Composable
fun HomeScreen(
    onSearchClick: () -> Unit,
    onCategoryClick: (CategoryDto) -> Unit,
    onProductClick: (String) -> Unit,
    onSeeAllCategories: () -> Unit,
    onSellerClick: (VendorDto) -> Unit,
    viewModel: HomeViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()

    Scaffold(
        topBar = { HomeHeader(onSearchClick) },
        containerColor = MaterialTheme.colorScheme.background,
    ) { padding ->
        when {
            uiState.isLoading && uiState.categories.isEmpty() -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.categories.isEmpty() ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            else -> HomeContent(
                banners = uiState.banners,
                categories = uiState.categories,
                vendors = uiState.vendors,
                topSelling = uiState.topSelling,
                newArrivals = uiState.newArrivals,
                onSellerClick = onSellerClick,
                onCategoryClick = onCategoryClick,
                onProductClick = onProductClick,
                onSeeAllCategories = onSeeAllCategories,
                modifier = Modifier.padding(padding),
            )
        }
    }
}

/** White header: logo + tagline, then a search field that opens the Search tab. */
@Composable
private fun HomeHeader(onSearchClick: () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.surface) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(start = 16.dp, end = 16.dp, top = 12.dp),
            ) {
                MintLogo(markSize = 34.dp)
                Text(
                    "Shop local makers,\ndelivered to your door",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.End,
                    modifier = Modifier.weight(1f),
                )
            }
            Surface(
                onClick = onSearchClick,
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 13.dp),
                ) {
                    Icon(
                        Icons.Filled.Search,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(20.dp),
                    )
                    Text(
                        "Search products or sellers",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(start = 10.dp),
                    )
                }
            }
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
        }
    }
}

@Composable
private fun HomeContent(
    banners: List<BannerDto>,
    categories: List<CategoryDto>,
    vendors: List<VendorDto>,
    topSelling: List<ProductDto>,
    newArrivals: List<ProductDto>,
    onSellerClick: (VendorDto) -> Unit,
    onCategoryClick: (CategoryDto) -> Unit,
    onProductClick: (String) -> Unit,
    onSeeAllCategories: () -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyVerticalGrid(
        columns = GridCells.Fixed(2),
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = GridGutter, end = GridGutter, top = GridGutter, bottom = 20.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                if (banners.isNotEmpty()) {
                    HomeBannerCarousel(banners = banners)
                }

                if (vendors.isNotEmpty()) {
                    Column {
                        SectionHeader(title = "Shop by seller")
                        SellerRail(vendors, onSellerClick)
                    }
                }

                Column {
                    SectionHeader(title = "Shop by category", actionLabel = "See all", onAction = onSeeAllCategories)
                    CategoryRail(categories, onCategoryClick)
                }

                TrustStrip()

                SectionHeader(title = "Top selling")
            }
        }
        items(topSelling, key = { it.id }) { product ->
            ProductCard(product = product, onClick = { onProductClick(product.id) })
        }
        if (newArrivals.isNotEmpty()) {
            item(span = { GridItemSpan(maxLineSpan) }) {
                SectionHeader(title = "New on Mint+", modifier = Modifier.padding(top = 10.dp))
            }
            items(newArrivals, key = { "new-" + it.id }) { product ->
                ProductCard(product = product, onClick = { onProductClick(product.id) })
            }
        }
    }
}

private val StoryRing = Brush.sweepGradient(listOf(Color(0xFF0369A1), Color(0xFF7CC4F0), Color(0xFF0369A1)))

/** Story-style round seller logos; each opens that seller's shop. */
@Composable
private fun SellerRail(vendors: List<VendorDto>, onSellerClick: (VendorDto) -> Unit) {
    LazyRow(
        contentPadding = PaddingValues(top = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        items(vendors, key = { it.id }) { vendor ->
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .width(80.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .clickable { onSellerClick(vendor) },
            ) {
                SellerAvatar(vendor, size = 72)
                Text(
                    text = vendor.name,
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }
        }
    }
}

@Composable
fun SellerAvatar(vendor: VendorDto, size: Int) {
    Box(
        modifier = Modifier
            .size(size.dp)
            .border(2.5.dp, StoryRing, CircleShape)
            .padding(4.dp)
            .clip(CircleShape)
            .background(Color.White),
        contentAlignment = Alignment.Center,
    ) {
        if (vendor.logoUrl.isNullOrBlank()) {
            Text(
                vendor.name.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.take(1).uppercase() },
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                color = Color(0xFF0A5C96),
            )
        } else {
            NetworkImage(
                url = vendor.logoUrl,
                contentDescription = vendor.name,
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxSize().background(Color.White).padding(6.dp),
            )
        }
    }
}

@Composable
private fun CategoryRail(categories: List<CategoryDto>, onCategoryClick: (CategoryDto) -> Unit) {
    LazyRow(
        contentPadding = PaddingValues(top = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        items(categories, key = { it.id }) { category ->
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .width(76.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .clickable { onCategoryClick(category) },
            ) {
                Box(
                    modifier = Modifier
                        .size(72.dp)
                        .clip(RoundedCornerShape(18.dp))
                        .background(MaterialTheme.colorScheme.primaryContainer),
                    contentAlignment = Alignment.Center,
                ) {
                    NetworkImage(
                        url = category.imageUrl,
                        contentDescription = null,
                        modifier = Modifier.size(72.dp),
                    )
                }
                Text(
                    text = category.name,
                    style = MaterialTheme.typography.labelMedium,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }
        }
    }
}

private data class TrustItem(val icon: ImageVector, val label: String)

private val TRUST_ITEMS = listOf(
    TrustItem(Icons.Outlined.Verified, "Quality\nchecked"),
    TrustItem(Icons.Outlined.LocalShipping, "Doorstep\ndelivery"),
    TrustItem(Icons.Outlined.Payments, "Cash or UPI\non delivery"),
    TrustItem(Icons.Outlined.ReceiptLong, "Bill with\nevery order"),
)

@Composable
private fun TrustStrip() {
    Surface(
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Row(modifier = Modifier.fillMaxWidth().padding(vertical = 14.dp, horizontal = 4.dp)) {
            TRUST_ITEMS.forEach { item ->
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.weight(1f),
                ) {
                    Box(
                        modifier = Modifier
                            .size(36.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(MaterialTheme.colorScheme.primaryContainer),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(item.icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                    }
                    Text(
                        item.label,
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
                        color = MaterialTheme.colorScheme.onSurface,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(top = 6.dp),
                    )
                }
            }
        }
    }
}
