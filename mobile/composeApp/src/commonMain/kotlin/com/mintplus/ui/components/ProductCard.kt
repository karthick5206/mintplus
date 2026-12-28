package com.mintplus.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.ui.unit.dp
import com.mintplus.shared.domain.priceWithTax
import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.shared.viewmodel.CartViewModel
import com.mintplus.ui.theme.LocalMintExtendedColors
import org.koin.compose.viewmodel.koinViewModel
import kotlin.math.roundToInt

/**
 * The price a shopper actually pays for one unit (GST included), the MRP to compare it with, and
 * the saving between them. MRP in India is tax-inclusive, so the comparison uses the GST-inclusive
 * price; comparing against the pre-tax price (as before) overstated every discount.
 */
data class ShopperPrice(val pay: Double, val mrp: Double?, val savePercent: Int, val saveAmount: Double)

fun ProductDto.shopperPrice(): ShopperPrice {
    val pay = priceWithTax
    val saving = mrp - pay
    return if (mrp > 0 && saving >= 0.5) {
        ShopperPrice(pay, mrp, ((saving / mrp) * 100).roundToInt(), saving)
    } else {
        ShopperPrice(pay, null, 0, 0.0)
    }
}

@Composable
fun ProductCard(product: ProductDto, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val cartViewModel: CartViewModel = koinViewModel()
    val cart by cartViewModel.cartSummary.collectAsState()
    val inCart = cart.items.firstOrNull { it.productId == product.id }?.quantity ?: 0
    val price = product.shopperPrice()
    val extended = LocalMintExtendedColors.current

    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(modifier = Modifier.clickable(onClick = onClick).padding(10.dp)) {
            Box {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1f)
                        .clip(MaterialTheme.shapes.small)
                        .background(MaterialTheme.colorScheme.surfaceContainerLow),
                    contentAlignment = Alignment.Center,
                ) {
                    NetworkImage(
                        url = product.logoUrl,
                        contentDescription = product.name,
                        modifier = Modifier.fillMaxWidth().aspectRatio(1f).padding(8.dp),
                    )
                }
                if (price.savePercent > 0) {
                    Text(
                        "${price.savePercent}% OFF",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.ExtraBold),
                        color = MaterialTheme.colorScheme.onSecondary,
                        modifier = Modifier
                            .padding(6.dp)
                            .clip(RoundedCornerShape(6.dp))
                            .background(MaterialTheme.colorScheme.secondary)
                            .padding(horizontal = 6.dp, vertical = 2.dp),
                    )
                }
            }

            product.units?.takeIf { it.isNotBlank() }?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 8.dp),
                )
            }
            product.vendorName?.takeIf { it.isNotBlank() && !it.equals("Mintplus", ignoreCase = true) }?.let {
                Text(
                    "by ${it}",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = if (product.units.isNullOrBlank()) 8.dp else 2.dp),
                )
            }
            Text(
                text = product.name,
                style = MaterialTheme.typography.titleSmall,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                // Two lines reserved so prices line up across a grid row.
                modifier = Modifier.padding(top = if (product.units.isNullOrBlank()) 8.dp else 2.dp).heightIn(min = 40.dp),
            )

            Spacer(Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        formatRupees(price.pay),
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    price.mrp?.let {
                        Text(
                            formatRupees(it),
                            style = MaterialTheme.typography.labelSmall,
                            textDecoration = TextDecoration.LineThrough,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                AddToCartControl(
                    quantity = inCart,
                    productName = product.name,
                    onAdd = { cartViewModel.add(product) },
                    onIncrement = { cartViewModel.incrementQuantity(product.id, inCart) },
                    onDecrement = { cartViewModel.decrementQuantity(product.id, inCart) },
                )
            }
            val deliveryNote = product.deliveryNote
            if (deliveryNote != null) {
                // Seller delivery rule (e.g. "Free delivery above ₹1,000 in TN").
                Text(
                    deliveryNote,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = 4.dp),
                )
            } else {
                Text(
                    if (product.deliveryCost <= 0.0) "Free delivery" else "+ ${formatRupees(product.deliveryCost)} delivery",
                    style = MaterialTheme.typography.labelSmall,
                    color = if (product.deliveryCost <= 0.0) extended.success else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
        }
    }
}

/** "ADD" until the item is in the cart, then a − qty + stepper in brand blue. */
@Composable
fun AddToCartControl(
    quantity: Int,
    productName: String,
    onAdd: () -> Unit,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
    modifier: Modifier = Modifier,
) {
    if (quantity <= 0) {
        OutlinedButton(
            onClick = onAdd,
            modifier = modifier.height(34.dp).semantics { contentDescription = "Add $productName to cart" },
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.5.dp, MaterialTheme.colorScheme.primary),
            contentPadding = PaddingValues(horizontal = 14.dp),
        ) {
            Text("ADD", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.ExtraBold), color = MaterialTheme.colorScheme.primary)
        }
    } else {
        Row(
            modifier = modifier
                .height(34.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(MaterialTheme.colorScheme.primary),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
        ) {
            StepperButton(Icons.Filled.Remove, "Remove one $productName", onDecrement)
            Text(
                quantity.toString(),
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.ExtraBold),
                color = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier.width(20.dp),
                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            )
            StepperButton(Icons.Filled.Add, "Add one more $productName", onIncrement)
        }
    }
}

@Composable
private fun StepperButton(icon: androidx.compose.ui.graphics.vector.ImageVector, description: String, onClick: () -> Unit) {
    Box(
        modifier = Modifier.size(width = 28.dp, height = 34.dp).clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = description, tint = MaterialTheme.colorScheme.onPrimary, modifier = Modifier.size(16.dp))
    }
}
