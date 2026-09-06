package com.mintplus.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

// Brand seeds carried over from the legacy app for continuity: primary red drives CTAs,
// secondary blue drives informational/secondary accents (matching how the legacy UI already
// implicitly split these roles). Refined for a denser, marketplace-grade look (Amazon/Flipkart
// pattern: brand-colored header, cards lifted off a soft neutral page background, a deep
// near-black text tone rather than pure black) while keeping the exact brand hues unchanged.
private val BrandRed = Color(0xFFDB261F)
private val BrandRedDark = Color(0xFFA3140F) // pressed/emphasis state, and the branded app-bar tone
private val BrandRedContainer = Color(0xFFFFDAD4)
private val OnBrandRedContainer = Color(0xFF5A0300)
private val BrandBlue = Color(0xFF0382C7)
private val BrandBlueContainer = Color(0xFFD3E9FF)
private val OnBrandBlueContainer = Color(0xFF00243B)

// Ink tone instead of flat black -- softer on the eyes across large text blocks, standard in
// dense retail UIs.
private val Ink = Color(0xFF1C1B1F)
private val PageBackground = Color(0xFFF3F1EF) // cards float on this, like Amazon's #EAEDED / Flipkart's #F1F3F6
private val CardSurface = Color(0xFFFFFFFF)
private val NeutralOutline = Color(0xFFD8D5D2)

val LightColorScheme = lightColorScheme(
    primary = BrandRed,
    onPrimary = Color.White,
    primaryContainer = BrandRedContainer,
    onPrimaryContainer = OnBrandRedContainer,
    inversePrimary = BrandRedDark,
    secondary = BrandBlue,
    onSecondary = Color.White,
    secondaryContainer = BrandBlueContainer,
    onSecondaryContainer = OnBrandBlueContainer,
    background = PageBackground,
    onBackground = Ink,
    surface = CardSurface,
    onSurface = Ink,
    surfaceVariant = Color(0xFFEDEAE7),
    onSurfaceVariant = Color(0xFF524F4C),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFFAF8F6),
    surfaceContainer = Color(0xFFF3F1EF),
    surfaceContainerHigh = Color(0xFFEDEBE8),
    surfaceContainerHighest = Color(0xFFE7E4E1),
    outline = Color(0xFF837E7A),
    outlineVariant = NeutralOutline,
    error = Color(0xFFBA1A1A),
)

val DarkColorScheme = darkColorScheme(
    primary = Color(0xFFFFB4A9),
    onPrimary = Color(0xFF680003),
    primaryContainer = Color(0xFF930006),
    onPrimaryContainer = BrandRedContainer,
    inversePrimary = BrandRed,
    secondary = Color(0xFF95CCFF),
    onSecondary = Color(0xFF00344F),
    secondaryContainer = Color(0xFF004B70),
    onSecondaryContainer = BrandBlueContainer,
    background = Color(0xFF17181A),
    surface = Color(0xFF1F2023),
    surfaceVariant = Color(0xFF44474A),
    surfaceContainerLowest = Color(0xFF121315),
    surfaceContainerLow = Color(0xFF1A1B1E),
    surfaceContainer = Color(0xFF1F2023),
    surfaceContainerHigh = Color(0xFF292A2D),
    surfaceContainerHighest = Color(0xFF343538),
    error = Color(0xFFFFB4AB),
)

data class MintExtendedColors(
    val success: Color,
    val onSuccess: Color,
    val warning: Color,
    val onWarning: Color,
)

val LightExtendedColors = MintExtendedColors(
    success = Color(0xFF2E7D32),
    onSuccess = Color.White,
    warning = Color(0xFFB26A00),
    onWarning = Color.White,
)

val DarkExtendedColors = MintExtendedColors(
    success = Color(0xFF8ED68F),
    onSuccess = Color(0xFF00390F),
    warning = Color(0xFFFFB870),
    onWarning = Color(0xFF4A2800),
)

val LocalMintExtendedColors = staticCompositionLocalOf { LightExtendedColors }

@Composable
fun ProvideMintExtendedColors(colors: MintExtendedColors, content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalMintExtendedColors provides colors, content = content)
}
