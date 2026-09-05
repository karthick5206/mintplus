package com.mintplus.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

// Brand seeds carried over from the legacy app for continuity: primary red drives CTAs,
// secondary blue drives informational/secondary accents (matching how the legacy UI already
// implicitly split these roles) -- everything else here is a fresh Material 3 token set.
private val BrandRed = Color(0xFFDB261F)
private val BrandRedContainer = Color(0xFFFFDAD4)
private val OnBrandRedContainer = Color(0xFF410001)
private val BrandBlue = Color(0xFF0382C7)
private val BrandBlueContainer = Color(0xFFCDE5FF)
private val OnBrandBlueContainer = Color(0xFF001D34)

val LightColorScheme = lightColorScheme(
    primary = BrandRed,
    onPrimary = Color.White,
    primaryContainer = BrandRedContainer,
    onPrimaryContainer = OnBrandRedContainer,
    secondary = BrandBlue,
    onSecondary = Color.White,
    secondaryContainer = BrandBlueContainer,
    onSecondaryContainer = OnBrandBlueContainer,
    background = Color(0xFFFFFBFF),
    surface = Color(0xFFFFFBFF),
    surfaceVariant = Color(0xFFF2F0F4),
    error = Color(0xFFBA1A1A),
)

val DarkColorScheme = darkColorScheme(
    primary = Color(0xFFFFB4A9),
    onPrimary = Color(0xFF680003),
    primaryContainer = Color(0xFF930006),
    onPrimaryContainer = BrandRedContainer,
    secondary = Color(0xFF95CCFF),
    onSecondary = Color(0xFF00344F),
    secondaryContainer = Color(0xFF004B70),
    onSecondaryContainer = BrandBlueContainer,
    background = Color(0xFF1A1B1E),
    surface = Color(0xFF1A1B1E),
    surfaceVariant = Color(0xFF44474A),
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
