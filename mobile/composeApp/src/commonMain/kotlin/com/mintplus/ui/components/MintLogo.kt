package com.mintplus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val TileBlue = Color(0xFF0A5C96)
private val RingBlue = Color(0xFF7CC4F0)
private val MarkRed = Color(0xFFD7261E)

/**
 * The Mint+ mark (original artwork, 2026-12): a blue rounded tile with two broken rings around a
 * white disc carrying a red "C" and plus. Drawn on the same 64-unit grid as the launcher icon
 * vectors in androidMain/res/drawable, so the app icon and the in-app logo always match.
 */
@Composable
fun MintLogoMark(size: Dp = 40.dp, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier.size(size)) { drawMintMark() }
}

/** Mark + "Mint+" wordmark, for app bars and the sign-in screens. */
@Composable
fun MintLogo(markSize: Dp = 34.dp, modifier: Modifier = Modifier, wordColor: Color = MaterialTheme.colorScheme.onSurface) {
    Row(modifier = modifier, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        MintLogoMark(size = markSize)
        Text(
            buildAnnotatedString {
                append("Mint")
                withStyle(SpanStyle(color = MarkRed)) { append("+") }
            },
            color = wordColor,
            style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold, fontSize = (markSize.value * 0.62f).sp),
        )
    }
}

private fun DrawScope.drawMintMark() {
    val u = size.minDimension / 64f
    val c = Offset(32f * u, 32f * u)

    drawRoundRect(TileBlue, cornerRadius = CornerRadius(15f * u))

    fun ring(radius: Float, color: Color, width: Float, vararg arcs: Pair<Float, Float>) {
        val topLeft = Offset(c.x - radius * u, c.y - radius * u)
        val arcSize = Size(radius * 2 * u, radius * 2 * u)
        arcs.forEach { (start, sweep) ->
            drawArc(color, start, sweep, useCenter = false, topLeft = topLeft, size = arcSize, style = Stroke(width * u, cap = StrokeCap.Round))
        }
    }

    // Outer ring r24.5: two 64-unit dashes (149.7°) starting at 35° and 215°.
    ring(24.5f, RingBlue, 3f, 35f to 149.7f, 215f to 149.7f)
    // Inner ring r18: one 96-unit dash (305.6°) starting at 200°.
    ring(18f, Color.White, 3f, 200f to 305.6f)
    // White disc.
    drawCircle(Color.White, radius = 12.5f * u, center = c)
    // Red "C": r7 arc opening to the right (±39.2°).
    ring(7f, MarkRed, 3.6f, 39.2f to 281.6f)
    // Red plus at the C's mouth.
    drawRect(MarkRed, topLeft = Offset(38.6f * u, 29f * u), size = Size(2.4f * u, 6f * u))
    drawRect(MarkRed, topLeft = Offset(36.8f * u, 30.8f * u), size = Size(6f * u, 2.4f * u))
}
