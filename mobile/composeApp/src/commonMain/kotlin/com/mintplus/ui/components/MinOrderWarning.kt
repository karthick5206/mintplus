package com.mintplus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.ui.theme.LocalMintExtendedColors

/** Amber notice shown in the cart and at checkout when a seller's items are below its minimum. */
@Composable
fun MinOrderWarning(vendorName: String, minOrderAmount: Double, amountShort: Double, modifier: Modifier = Modifier) {
    val warning = LocalMintExtendedColors.current.warning
    Text(
        "Minimum order from $vendorName is ${formatRupees(minOrderAmount)}. Add ${formatRupees(amountShort)} more.",
        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
        color = warning,
        modifier = modifier
            .fillMaxWidth()
            .background(warning.copy(alpha = 0.12f), RoundedCornerShape(10.dp))
            .padding(horizontal = 12.dp, vertical = 10.dp),
    )
}
