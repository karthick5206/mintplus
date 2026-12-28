package com.mintplus.ui.screens.auth

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.network.SettingsApi
import com.mintplus.ui.components.MintLogoMark
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.koin.compose.koinInject

/** Keep in sync with composeApp's android { defaultConfig { versionName } }. */
private const val APP_VERSION = "9.2.2"

/** Long enough for the logo animation to land, short enough not to feel like a wait. */
private const val MIN_SPLASH_MS = 1300L

private val SplashBlue = Color(0xFF0A5C96)
private val SplashBlueLight = Color(0xFF1679B8)
private val SplashBlueDeep = Color(0xFF08467A)
private val RingBlue = Color(0xFF7CC4F0)

@Composable
fun SplashScreen(onNavigateHome: () -> Unit, onNavigateSignin: () -> Unit, onForceUpdate: (String) -> Unit) {
    val sessionStore = koinInject<SessionStore>()
    val settingsApi = koinInject<SettingsApi>()

    val logoScale = remember { Animatable(0.3f) }
    val logoAlpha = remember { Animatable(0f) }
    val titleRise = remember { Animatable(1f) } // 1 = hidden below, 0 = in place
    val taglineRise = remember { Animatable(1f) }

    LaunchedEffect(Unit) {
        launch { logoAlpha.animateTo(1f, tween(350)) }
        launch { logoScale.animateTo(1f, spring(dampingRatio = 0.55f, stiffness = Spring.StiffnessLow)) }
        launch { delay(420); titleRise.animateTo(0f, tween(550, easing = FastOutSlowInEasing)) }
        launch { delay(620); taglineRise.animateTo(0f, tween(550, easing = FastOutSlowInEasing)) }
    }

    LaunchedEffect(Unit) {
        // The version check runs while the animation plays; whichever takes longer decides when we
        // leave. If the backend isn't reachable, proceed rather than block forever.
        val forceUpdate = coroutineScope {
            val check = async { runCatching { settingsApi.getAppVersion(platform = "android", version = APP_VERSION) }.getOrNull() }
            delay(MIN_SPLASH_MS)
            check.await()
        }

        if (forceUpdate?.forceUpdate == true) {
            onForceUpdate(forceUpdate.minVersion)
        } else if (sessionStore.isLoggedIn) {
            onNavigateHome()
        } else {
            onNavigateSignin()
        }
    }

    val pulse = rememberInfiniteTransition(label = "splash")
    val halo by pulse.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1600, easing = LinearEasing), RepeatMode.Restart),
        label = "halo",
    )
    val loader by pulse.animateFloat(
        initialValue = -0.4f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1400, easing = FastOutSlowInEasing), RepeatMode.Restart),
        label = "loader",
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.radialGradient(
                    0f to SplashBlueLight,
                    0.55f to SplashBlue,
                    1f to SplashBlueDeep,
                    radius = 1400f,
                ),
            ),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.padding(horizontal = 24.dp).offset(y = (-24).dp),
        ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.size(200.dp)) {
                // A soft ring that grows out from behind the logo and fades.
                Canvas(Modifier.fillMaxSize()) {
                    val r = size.minDimension / 2f * (0.5f + halo)
                    drawCircle(
                        color = RingBlue.copy(alpha = 0.55f * (1f - halo)),
                        radius = r,
                        style = Stroke(width = 2.dp.toPx()),
                    )
                }
                MintLogoMark(
                    size = 120.dp,
                    modifier = Modifier.graphicsLayer {
                        scaleX = logoScale.value
                        scaleY = logoScale.value
                        alpha = logoAlpha.value
                    },
                )
            }
            Text(
                "Mint+",
                style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.ExtraBold, fontSize = 40.sp),
                color = Color.White,
                modifier = Modifier.graphicsLayer {
                    translationY = titleRise.value * 18.dp.toPx()
                    alpha = 1f - titleRise.value
                },
            )
            Text(
                "Shop local makers, delivered to your door",
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                color = Color(0xFFD8EBF6),
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .padding(top = 8.dp)
                    .graphicsLayer {
                        translationY = taglineRise.value * 18.dp.toPx()
                        alpha = 1f - taglineRise.value
                    },
            )
            // Slim indeterminate loading bar.
            Box(
                modifier = Modifier
                    .padding(top = 28.dp)
                    .width(120.dp)
                    .height(4.dp)
                    .clip(RoundedCornerShape(2.dp))
                    .background(Color.White.copy(alpha = 0.25f)),
            ) {
                Box(
                    Modifier
                        .width(48.dp)
                        .height(4.dp)
                        .graphicsLayer { translationX = loader * 120.dp.toPx() }
                        .clip(RoundedCornerShape(2.dp))
                        .background(Color.White),
                )
            }
        }

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(bottom = 24.dp),
        ) {
            Text("A product of", fontSize = 12.sp, color = Color.White.copy(alpha = 0.7f))
            Text(
                "Vibhav Enterprise Solutions",
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White,
            )
        }
    }
}
