package com.mintplus.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import com.mintplus.resources.Res
import com.mintplus.resources.plus_jakarta_sans_bold
import com.mintplus.resources.plus_jakarta_sans_extrabold
import com.mintplus.resources.plus_jakarta_sans_medium
import com.mintplus.resources.plus_jakarta_sans_regular
import com.mintplus.resources.plus_jakarta_sans_semibold
import org.jetbrains.compose.resources.Font as ComposeFont

// Plus Jakarta Sans (SIL Open Font License 1.1, see files/OFL-PlusJakartaSans.txt) replaces the
// previously bundled Proxima Nova, a commercial font the app had no embedding licence on record for.
@Composable
fun mintFontFamily(): FontFamily = FontFamily(
    ComposeFont(Res.font.plus_jakarta_sans_regular, FontWeight.Normal),
    ComposeFont(Res.font.plus_jakarta_sans_medium, FontWeight.Medium),
    ComposeFont(Res.font.plus_jakarta_sans_semibold, FontWeight.SemiBold),
    ComposeFont(Res.font.plus_jakarta_sans_bold, FontWeight.Bold),
    ComposeFont(Res.font.plus_jakarta_sans_extrabold, FontWeight.ExtraBold),
)

@Composable
fun mintTypography(): Typography {
    val family = mintFontFamily()
    val base = Typography()
    fun TextStyle.jakarta(weight: FontWeight? = null) = copy(fontFamily = family, fontWeight = weight ?: fontWeight)

    return base.copy(
        displayLarge = base.displayLarge.jakarta(FontWeight.ExtraBold),
        displayMedium = base.displayMedium.jakarta(FontWeight.ExtraBold),
        displaySmall = base.displaySmall.jakarta(FontWeight.ExtraBold),
        headlineLarge = base.headlineLarge.jakarta(FontWeight.ExtraBold),
        headlineMedium = base.headlineMedium.jakarta(FontWeight.ExtraBold),
        headlineSmall = base.headlineSmall.jakarta(FontWeight.ExtraBold),
        titleLarge = base.titleLarge.jakarta(FontWeight.ExtraBold),
        titleMedium = base.titleMedium.jakarta(FontWeight.Bold),
        titleSmall = base.titleSmall.jakarta(FontWeight.SemiBold),
        bodyLarge = base.bodyLarge.jakarta(),
        bodyMedium = base.bodyMedium.jakarta(),
        bodySmall = base.bodySmall.jakarta(),
        labelLarge = base.labelLarge.jakarta(FontWeight.Bold),
        labelMedium = base.labelMedium.jakarta(FontWeight.SemiBold),
        labelSmall = base.labelSmall.jakarta(FontWeight.SemiBold),
    )
}
