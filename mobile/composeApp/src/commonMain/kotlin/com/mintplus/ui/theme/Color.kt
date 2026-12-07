package com.mintplus.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

// 2026-12 redesign: blue (the Mint+ logo tile) is the brand and action colour; red is kept for
// offers and the cart badge only, so it no longer reads as an error state across the whole app.
private val BrandBlue = Color(0xFF0369A1)          // white text on it: 5.9:1
private val BrandBlueContainer = Color(0xFFE8F3FA)
private val OnBrandBlueContainer = Color(0xFF0A2E45)
private val LogoBlue = Color(0xFF0A5C96)           // app icon tile
private val OfferRed = Color(0xFFC8251D)           // white text on it: 5.6:1
private val OfferRedContainer = Color(0xFFFDE7E5)
private val OnOfferRedContainer = Color(0xFF5A0B07)

private val Ink = Color(0xFF10202F)
private val InkMuted = Color(0xFF536273)           // on white: 6.1:1
private val PageBackground = Color(0xFFF4F6F8)
private val CardSurface = Color(0xFFFFFFFF)
private val Hairline = Color(0xFFE3E8EE)

val LightColorScheme = lightColorScheme(
    primary = BrandBlue,
    onPrimary = Color.White,
    primaryContainer = BrandBlueContainer,
    onPrimaryContainer = OnBrandBlueContainer,
    inversePrimary = LogoBlue,
    secondary = OfferRed,
    onSecondary = Color.White,
    secondaryContainer = OfferRedContainer,
    onSecondaryContainer = OnOfferRedContainer,
    tertiary = Color(0xFFB7791F),
    onTertiary = Color.White,
    background = PageBackground,
    onBackground = Ink,
    surface = CardSurface,
    onSurface = Ink,
    surfaceVariant = Color(0xFFEEF1F4),
    onSurfaceVariant = InkMuted,
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFF8FAFB),
    surfaceContainer = PageBackground,
    surfaceContainerHigh = Color(0xFFEEF1F4),
    surfaceContainerHighest = Color(0xFFE6EAEE),
    outline = Color(0xFF8795A5),
    outlineVariant = Hairline,
    error = Color(0xFFBA1A1A),
)

val DarkColorScheme = darkColorScheme(
    primary = Color(0xFF7CC4F0),
    onPrimary = Color(0xFF00344F),
    primaryContainer = Color(0xFF0A4A72),
    onPrimaryContainer = BrandBlueContainer,
    inversePrimary = BrandBlue,
    secondary = Color(0xFFFFB4A9),
    onSecondary = Color(0xFF680003),
    secondaryContainer = Color(0xFF8C1C15),
    onSecondaryContainer = OfferRedContainer,
    background = Color(0xFF0F1720),
    onBackground = Color(0xFFE6EAEE),
    surface = Color(0xFF17212B),
    onSurface = Color(0xFFE6EAEE),
    surfaceVariant = Color(0xFF24303B),
    onSurfaceVariant = Color(0xFFB4C0CC),
    surfaceContainerLowest = Color(0xFF0B1218),
    surfaceContainerLow = Color(0xFF131C25),
    surfaceContainer = Color(0xFF17212B),
    surfaceContainerHigh = Color(0xFF202B36),
    surfaceContainerHighest = Color(0xFF2A3642),
    outline = Color(0xFF6F7D8B),
    outlineVariant = Color(0xFF2E3A46),
    error = Color(0xFFFFB4AB),
)

data class MintExtendedColors(
    val success: Color,
    val onSuccess: Color,
    val successContainer: Color,
    val warning: Color,
    val onWarning: Color,
    val logoTile: Color,
)

val LightExtendedColors = MintExtendedColors(
    success = Color(0xFF15703A),
    onSuccess = Color.White,
    successContainer = Color(0xFFE7F5EC),
    warning = Color(0xFFB26A00),
    onWarning = Color.White,
    logoTile = LogoBlue,
)

val DarkExtendedColors = MintExtendedColors(
    success = Color(0xFF8ED68F),
    onSuccess = Color(0xFF00390F),
    successContainer = Color(0xFF173B25),
    warning = Color(0xFFFFB870),
    onWarning = Color(0xFF4A2800),
    logoTile = LogoBlue,
)

val LocalMintExtendedColors = staticCompositionLocalOf { LightExtendedColors }

@Composable
fun ProvideMintExtendedColors(colors: MintExtendedColors, content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalMintExtendedColors provides colors, content = content)
}
