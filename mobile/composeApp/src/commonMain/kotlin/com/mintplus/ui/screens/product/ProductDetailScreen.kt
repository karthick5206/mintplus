package com.mintplus.ui.screens.product

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.ZoomIn
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.mintplus.shared.domain.priceWithTax
import com.mintplus.shared.domain.taxRate
import com.mintplus.shared.network.dto.ReviewDto
import com.mintplus.shared.viewmodel.ProductDetailViewModel
import com.mintplus.ui.components.ShopperPrice
import com.mintplus.ui.components.formatRupees
import com.mintplus.ui.components.shopperPrice
import com.mintplus.ui.components.DiscountBadge
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.ImageViewerDialog
import com.mintplus.ui.components.NetworkImage
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.SecondaryButton
import com.mintplus.ui.theme.LocalMintExtendedColors
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductDetailScreen(
    productId: String,
    onBack: () -> Unit,
    onGoToCart: () -> Unit,
) {
    // Koin's ViewModelStore caches instances by class name, not by constructor params -- without a
    // distinguishing key, navigating from one product's detail screen to another's would reuse the
    // first product's cached ViewModel (and its already-loaded, now-wrong data) instead of creating
    // a fresh one for the new productId.
    val viewModel: ProductDetailViewModel = koinViewModel(key = "product-detail-$productId", parameters = { parametersOf(productId) })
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
                title = {
                    Text(
                        uiState.product?.name.orEmpty(),
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 1,
                        overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                    )
                },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
        bottomBar = {
            if (uiState.product != null) {
                Surface(shadowElevation = 10.dp, color = MaterialTheme.colorScheme.surface) {
                    Row(
                        modifier = Modifier.fillMaxWidth().navigationBarsPadding().padding(MintSpacing.md),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(MintSpacing.md),
                    ) {
                        QuantityStepper(
                            quantity = quantity,
                            onIncrement = { quantity++ },
                            onDecrement = { if (quantity > 1) quantity-- },
                        )
                        PrimaryButton(
                            text = "Add to cart · ${formatRupees((uiState.product?.priceWithTax ?: 0.0) * quantity)}",
                            modifier = Modifier.weight(1f),
                            onClick = { viewModel.addToCart(quantity) },
                        )
                    }
                }
            }
        },
    ) { padding ->
        when {
            uiState.isLoading && uiState.product == null -> FullScreenLoading(Modifier.padding(padding))
            uiState.errorMessage != null && uiState.product == null ->
                ErrorMessage(uiState.errorMessage!!, Modifier.padding(padding))
            uiState.product != null -> {
                val product = uiState.product!!
                val shopperPrice = product.shopperPrice()
                val discountPercent = shopperPrice.savePercent

                val images = remember(product.id) {
                    product.imageUrls.ifEmpty { listOfNotNull(product.logoUrl) }
                }
                var viewerOpen by remember(product.id) { mutableStateOf(false) }
                var viewerIndex by remember(product.id) { mutableIntStateOf(0) }

                Column(
                    modifier = Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState())
                        .background(MaterialTheme.colorScheme.background),
                ) {
                    Box {
                        if (images.size > 1) {
                            val pagerState = rememberPagerState(pageCount = { images.size })
                            Box(modifier = Modifier.fillMaxWidth().aspectRatio(1f)) {
                                HorizontalPager(state = pagerState, modifier = Modifier.fillMaxSize()) { page ->
                                    Box(
                                        modifier = Modifier.fillMaxSize()
                                            .background(MaterialTheme.colorScheme.surfaceContainerLow)
                                            .clickable {
                                                viewerIndex = page
                                                viewerOpen = true
                                            },
                                    ) {
                                        NetworkImage(
                                            url = images[page],
                                            contentDescription = product.name,
                                            modifier = Modifier.fillMaxSize(),
                                        )
                                    }
                                }
                                Row(
                                    modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = MintSpacing.sm),
                                ) {
                                    repeat(images.size) { index ->
                                        val selected = pagerState.currentPage == index
                                        Box(
                                            modifier = Modifier
                                                .padding(horizontal = 3.dp)
                                                .size(if (selected) 8.dp else 6.dp)
                                                .clip(RoundedCornerShape(50))
                                                .background(if (selected) MaterialTheme.colorScheme.primary else Color.White.copy(alpha = 0.6f)),
                                        )
                                    }
                                }
                            }
                        } else {
                            Box(
                                modifier = Modifier.fillMaxWidth().aspectRatio(1f)
                                    .background(MaterialTheme.colorScheme.surfaceContainerLow)
                                    .clickable(enabled = images.isNotEmpty()) {
                                        viewerIndex = 0
                                        viewerOpen = true
                                    },
                            ) {
                                NetworkImage(
                                    url = images.firstOrNull(),
                                    contentDescription = product.name,
                                    modifier = Modifier.fillMaxWidth().aspectRatio(1f),
                                )
                            }
                        }
                        if (discountPercent > 0) {
                            DiscountBadge(percentOff = discountPercent, modifier = Modifier.padding(MintSpacing.md))
                        }
                        if (images.isNotEmpty()) {
                            Row(
                                modifier = Modifier
                                    .align(Alignment.TopEnd)
                                    .padding(MintSpacing.md)
                                    .clip(RoundedCornerShape(50))
                                    .background(Color.Black.copy(alpha = 0.5f))
                                    .padding(horizontal = MintSpacing.sm, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Filled.ZoomIn, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                                Text(
                                    "Tap to zoom",
                                    color = Color.White,
                                    style = MaterialTheme.typography.labelSmall,
                                    modifier = Modifier.padding(start = 4.dp),
                                )
                            }
                        }
                    }

                    if (viewerOpen) {
                        ImageViewerDialog(images = images, initialIndex = viewerIndex, onDismiss = { viewerOpen = false })
                    }

                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.surface, shape = MaterialTheme.shapes.large)
                            .padding(MintSpacing.md),
                    ) {
                        Text(product.name, style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold))
                        product.units?.let {
                            Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (product.reviewCount > 0) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(top = MintSpacing.xs),
                            ) {
                                StarRow(rating = product.averageRating ?: 0.0)
                                Text(
                                    "${roundToOneDecimal(product.averageRating ?: 0.0)} (${product.reviewCount})",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(start = MintSpacing.xs),
                                )
                            }
                        }

                        PriceBlock(shopperPrice, product.taxRate)

                        val deliveryInfo = product.deliveryInfo
                        if (deliveryInfo != null) {
                            // Seller delivery rule, in full.
                            Row(
                                verticalAlignment = Alignment.Top,
                                modifier = Modifier.padding(top = MintSpacing.sm),
                            ) {
                                Icon(
                                    Icons.Filled.LocalShipping,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(16.dp).padding(top = 1.dp),
                                )
                                Text(
                                    deliveryInfo,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(start = MintSpacing.xs),
                                )
                            }
                        } else if (product.deliveryCost <= 0.0) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(top = MintSpacing.sm),
                            ) {
                                Icon(
                                    Icons.Filled.LocalShipping,
                                    contentDescription = null,
                                    tint = LocalMintExtendedColors.current.success,
                                    modifier = Modifier.size(16.dp),
                                )
                                Text(
                                    "Free delivery on this item",
                                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                                    color = LocalMintExtendedColors.current.success,
                                    modifier = Modifier.padding(start = MintSpacing.xs),
                                )
                            }
                        }

                        if (product.lowStock) {
                            Text(
                                "Limited stock — we'll arrange this for you if it runs out before delivery.",
                                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                                color = LocalMintExtendedColors.current.warning,
                                modifier = Modifier.padding(top = MintSpacing.sm),
                            )
                        }

                        product.description?.let {
                            Text(
                                "Product details",
                                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                modifier = Modifier.padding(top = MintSpacing.lg, bottom = MintSpacing.xs),
                            )
                            Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }

                        HorizontalDivider(modifier = Modifier.padding(top = MintSpacing.lg, bottom = MintSpacing.md))
                        ReviewsSection(uiState = uiState, viewModel = viewModel)
                    }
                }
            }
        }
    }
}

/** Star display + write/edit form + the review list, all keyed off the shared ViewModel state so
 * submitting or deleting a review refreshes both the summary above (product.reviewCount/average)
 * and this list in one round trip. */
@Composable
private fun ReviewsSection(
    uiState: com.mintplus.shared.viewmodel.ProductDetailUiState,
    viewModel: ProductDetailViewModel,
) {
    var showForm by remember { mutableStateOf(false) }
    var draftRating by remember { mutableIntStateOf(5) }
    var draftComment by remember { mutableStateOf("") }

    fun openForm(existing: ReviewDto?) {
        draftRating = existing?.rating ?: 5
        draftComment = existing?.comment ?: ""
        showForm = true
    }

    Column {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("Ratings & reviews", style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold))
            val summary = uiState.reviews?.summary
            if (summary != null && summary.reviewCount > 0) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    StarRow(rating = summary.averageRating ?: 0.0)
                    Text(
                        " ${roundToOneDecimal(summary.averageRating ?: 0.0)} (${summary.reviewCount})",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }

        val myReview = uiState.myReview?.review
        val canReview = uiState.myReview?.canReview == true

        Column(modifier = Modifier.padding(top = MintSpacing.sm)) {
            when {
                !uiState.isSignedIn -> Text(
                    "Sign in to write a review after your order is delivered.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                showForm -> {
                    StarPicker(rating = draftRating, onRatingChange = { draftRating = it })
                    OutlinedTextField(
                        value = draftComment,
                        onValueChange = { draftComment = it },
                        placeholder = { Text("Share your experience with this product (optional)") },
                        keyboardOptions = KeyboardOptions.Default,
                        modifier = Modifier.fillMaxWidth().padding(top = MintSpacing.sm),
                        minLines = 3,
                    )
                    val reviewError = uiState.reviewError
                    if (reviewError != null) {
                        ErrorMessage(reviewError)
                    }
                    Row(modifier = Modifier.padding(top = MintSpacing.sm), horizontalArrangement = Arrangement.spacedBy(MintSpacing.sm)) {
                        PrimaryButton(
                            text = if (uiState.isSubmittingReview) "Saving…" else "Submit review",
                            modifier = Modifier.weight(1f),
                            isLoading = uiState.isSubmittingReview,
                            onClick = { viewModel.submitReview(draftRating, draftComment); showForm = false },
                        )
                        SecondaryButton(text = "Cancel", modifier = Modifier.weight(1f), onClick = { showForm = false })
                    }
                }
                myReview != null -> {
                    val mine = myReview
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.surfaceContainerLow, MaterialTheme.shapes.medium)
                            .padding(MintSpacing.sm),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            StarRow(rating = mine.rating.toDouble())
                            Row {
                                TextButton(onClick = { openForm(mine) }) { Text("Edit") }
                                TextButton(onClick = { viewModel.deleteReview() }) { Text("Delete") }
                            }
                        }
                        mine.comment?.let {
                            Text(it, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = MintSpacing.xs))
                        }
                        Text(
                            "Your review",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(top = MintSpacing.xs),
                        )
                    }
                }
                canReview -> {
                    SecondaryButton(text = "Write a review", onClick = { openForm(null) })
                }
                else -> Text(
                    "You can review this product once your order is delivered.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        val otherReviews = uiState.reviews?.items?.filter { it.id != myReview?.id } ?: emptyList()
        if (otherReviews.isEmpty() && uiState.reviews?.items?.isEmpty() == true) {
            Text(
                "No reviews yet — be the first to share your experience.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = MintSpacing.md),
            )
        }
        Column(modifier = Modifier.padding(top = MintSpacing.md), verticalArrangement = Arrangement.spacedBy(MintSpacing.md)) {
            otherReviews.forEach { review ->
                Column {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(review.customerName, style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold))
                        StarRow(rating = review.rating.toDouble())
                    }
                    review.comment?.let {
                        Text(it, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 2.dp))
                    }
                    Text(
                        review.createdAt.take(10),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(top = 2.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun StarRow(rating: Double) {
    val filled = rating.roundToInt().coerceIn(0, 5)
    Text(
        "★".repeat(filled) + "☆".repeat(5 - filled),
        style = MaterialTheme.typography.bodyMedium,
        color = LocalMintExtendedColors.current.warning,
    )
}

@Composable
private fun StarPicker(rating: Int, onRatingChange: (Int) -> Unit) {
    Row {
        (1..5).forEach { star ->
            Text(
                if (star <= rating) "★" else "☆",
                style = MaterialTheme.typography.headlineSmall,
                color = LocalMintExtendedColors.current.warning,
                modifier = Modifier.clickable { onRatingChange(star) }.padding(end = 4.dp),
            )
        }
    }
}

private fun roundToOneDecimal(value: Double): Double = kotlin.math.round(value * 10) / 10.0

@Composable
private fun QuantityStepper(
    quantity: Int,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.clip(MaterialTheme.shapes.extraLarge).background(MaterialTheme.colorScheme.surfaceContainerHigh),
    ) {
        StepperButton(symbol = "−", onClick = onDecrement)
        Text(
            "$quantity",
            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
            modifier = Modifier.padding(horizontal = MintSpacing.sm),
        )
        StepperButton(symbol = "+", onClick = onIncrement)
    }
}

@Composable
private fun StepperButton(symbol: String, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .size(36.dp)
            .clip(CircleShape)
            .background(MaterialTheme.colorScheme.surface)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(symbol, style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary)
    }
}

/** Pay price (GST included) large, MRP struck through, and a green "You save" chip. */
@Composable
private fun PriceBlock(price: ShopperPrice, taxRate: Double) {
    val extended = LocalMintExtendedColors.current
    Column(modifier = Modifier.padding(top = MintSpacing.sm)) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text(formatRupees(price.pay), style = MaterialTheme.typography.headlineMedium)
            price.mrp?.let {
                Text(
                    "MRP ${formatRupees(it)}",
                    style = MaterialTheme.typography.bodyMedium,
                    textDecoration = TextDecoration.LineThrough,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(start = MintSpacing.sm, bottom = 4.dp),
                )
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 4.dp)) {
            if (price.savePercent > 0) {
                Text(
                    "You save ${formatRupees(price.saveAmount)} (${price.savePercent}%)",
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                    color = extended.success,
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(extended.successContainer)
                        .padding(horizontal = 8.dp, vertical = 3.dp),
                )
            }
            Text(
                if (taxRate > 0) "Inclusive of all taxes" else "No GST on this item",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(start = if (price.savePercent > 0) MintSpacing.sm else 0.dp),
            )
        }
    }
}
