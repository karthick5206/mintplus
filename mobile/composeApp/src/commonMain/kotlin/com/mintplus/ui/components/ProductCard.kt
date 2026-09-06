package com.mintplus.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.mintplus.shared.domain.priceWithTax
import com.mintplus.shared.domain.taxRate
import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.ui.theme.MintSpacing
import kotlin.math.roundToInt

@Composable
fun ProductCard(product: ProductDto, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val discountPercent = if (product.mrp > product.price && product.mrp > 0) {
        (((product.mrp - product.price) / product.mrp) * 100).roundToInt()
    } else 0

    Card(
        modifier = modifier.fillMaxWidth().clickable(onClick = onClick),
        shape = MaterialTheme.shapes.medium,
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp, pressedElevation = 4.dp),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(modifier = Modifier.padding(MintSpacing.sm)) {
            Box {
                NetworkImage(
                    url = product.logoUrl,
                    contentDescription = product.name,
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1f)
                        .clip(MaterialTheme.shapes.small),
                )
                if (discountPercent > 0) {
                    DiscountBadge(
                        percentOff = discountPercent,
                        modifier = Modifier.padding(MintSpacing.xs),
                    )
                }
            }

            Text(
                text = product.name,
                style = MaterialTheme.typography.titleSmall,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(top = MintSpacing.sm),
            )

            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = MintSpacing.xs)) {
                Text(
                    text = "₹${product.price}",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = MaterialTheme.colorScheme.primary,
                )
                if (product.mrp > product.price) {
                    Text(
                        text = "₹${product.mrp}",
                        style = MaterialTheme.typography.bodySmall,
                        textDecoration = TextDecoration.LineThrough,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(start = MintSpacing.xs),
                    )
                }
            }
            if (product.taxRate > 0) {
                Text(
                    text = "₹${roundTo2(product.priceWithTax)} incl. GST",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

private fun roundTo2(value: Double): Double = kotlin.math.round(value * 100) / 100
