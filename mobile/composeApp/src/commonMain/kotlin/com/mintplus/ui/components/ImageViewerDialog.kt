package com.mintplus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.backhandler.BackHandler
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.mintplus.ui.theme.MintSpacing
import kotlin.math.roundToInt

/**
 * Fullscreen pinch-to-zoom/pan image viewer, swipeable across multiple images. Mirrors the
 * lightbox used for product images on the web storefront (tap-to-zoom, +/- controls, page count).
 *
 * The controls sit in their own fixed-height header ABOVE the pager (a Column, not a Box overlay)
 * so the pinch/pan gesture region never overlaps the close/zoom buttons -- overlapping them let a
 * real finger's tiny jitter on tap get swallowed by the transform-gesture detector, silently
 * cancelling the button click. A BackHandler is registered here too: the app's own screen
 * navigation has a BackHandler of its own (see App.kt), and without one scoped to this dialog the
 * system back press was popping the underlying screen instead of closing the viewer.
 */
@OptIn(ExperimentalComposeUiApi::class)
@Composable
fun ImageViewerDialog(images: List<String>, initialIndex: Int, onDismiss: () -> Unit) {
    if (images.isEmpty()) return
    val pagerState = rememberPagerState(initialPage = initialIndex.coerceIn(0, images.lastIndex)) { images.size }
    var scale by remember { mutableFloatStateOf(1f) }
    var offset by remember { mutableStateOf(Offset.Zero) }

    LaunchedEffect(pagerState.currentPage) {
        scale = 1f
        offset = Offset.Zero
    }

    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        BackHandler(enabled = true) { onDismiss() }

        Column(modifier = Modifier.fillMaxSize().background(Color.Black)) {
            Row(
                modifier = Modifier.fillMaxWidth().height(56.dp).padding(horizontal = MintSpacing.md),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = if (images.size > 1) "${pagerState.currentPage + 1} / ${images.size}" else "",
                    color = Color.White,
                    style = MaterialTheme.typography.bodyMedium,
                )
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(MintSpacing.sm)) {
                    ViewerControlButton(onClick = {
                        val next = (scale - 0.5f).coerceIn(1f, 5f)
                        scale = next
                        if (next <= 1f) offset = Offset.Zero
                    }) {
                        Text("−", color = Color.White, style = MaterialTheme.typography.titleMedium)
                    }
                    Text(
                        "${(scale * 100).roundToInt()}%",
                        color = Color.White,
                        style = MaterialTheme.typography.labelSmall,
                    )
                    ViewerControlButton(onClick = { scale = (scale + 0.5f).coerceIn(1f, 5f) }) {
                        Text("+", color = Color.White, style = MaterialTheme.typography.titleMedium)
                    }
                    ViewerControlButton(onClick = onDismiss) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = Color.White, modifier = Modifier.size(18.dp))
                    }
                }
            }

            HorizontalPager(
                state = pagerState,
                userScrollEnabled = scale <= 1f,
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .pointerInput(Unit) {
                        detectTransformGestures { _, pan, zoom, _ ->
                            val newScale = (scale * zoom).coerceIn(1f, 5f)
                            scale = newScale
                            offset = if (newScale <= 1f) Offset.Zero else offset + pan
                        }
                    },
            ) { page ->
                NetworkImage(
                    url = images[page],
                    contentDescription = null,
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .fillMaxSize()
                        .graphicsLayer(scaleX = scale, scaleY = scale, translationX = offset.x, translationY = offset.y),
                )
            }
        }
    }
}

@Composable
private fun ViewerControlButton(onClick: () -> Unit, content: @Composable () -> Unit) {
    Box(
        modifier = Modifier
            .size(32.dp)
            .clip(CircleShape)
            .background(Color.White.copy(alpha = 0.15f))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        content()
    }
}
