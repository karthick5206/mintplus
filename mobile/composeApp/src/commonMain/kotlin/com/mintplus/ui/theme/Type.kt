package com.mintplus.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import com.mintplus.resources.Res
import com.mintplus.resources.nunito_bold
import com.mintplus.resources.proxima_nova
import org.jetbrains.compose.resources.Font as ComposeFont

@Composable
fun mintTypography(): Typography {
    val proximaNova = FontFamily(ComposeFont(Res.font.proxima_nova, FontWeight.Normal))
    val nunitoBold = FontFamily(ComposeFont(Res.font.nunito_bold, FontWeight.Bold))
    val base = Typography()

    return base.copy(
        displayLarge = base.displayLarge.copy(fontFamily = nunitoBold),
        displayMedium = base.displayMedium.copy(fontFamily = nunitoBold),
        headlineLarge = base.headlineLarge.copy(fontFamily = nunitoBold),
        headlineMedium = base.headlineMedium.copy(fontFamily = nunitoBold),
        headlineSmall = base.headlineSmall.copy(fontFamily = nunitoBold),
        titleLarge = base.titleLarge.copy(fontFamily = nunitoBold),
        titleMedium = base.titleMedium.copy(fontFamily = proximaNova),
        titleSmall = base.titleSmall.copy(fontFamily = proximaNova),
        bodyLarge = base.bodyLarge.copy(fontFamily = proximaNova),
        bodyMedium = base.bodyMedium.copy(fontFamily = proximaNova),
        bodySmall = base.bodySmall.copy(fontFamily = proximaNova),
        labelLarge = base.labelLarge.copy(fontFamily = proximaNova),
        labelMedium = base.labelMedium.copy(fontFamily = proximaNova),
        labelSmall = base.labelSmall.copy(fontFamily = proximaNova),
    )
}
