package com.mintplus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.ui.theme.MintSpacing
import kotlinx.coroutines.delay

data class Banner(val imageUrl: String, val title: String)

private val HOME_BANNERS = listOf(
    Banner(
        imageUrl = "https://placehold.co/900x400/DB261F/FFFFFF.png?text=Fresh+Groceries",
        title = "Fresh groceries, delivered fast",
    ),
    Banner(
        imageUrl = "https://placehold.co/900x400/0382C7/FFFFFF.png?text=Up+to+30%25+Off",
        title = "Up to 30% off snacks",
    ),
    Banner(
        imageUrl = "https://placehold.co/900x400/2E7D32/FFFFFF.png?text=Free+Delivery",
        title = "Free delivery on your first order",
    ),
)

@Composable
fun HomeBannerCarousel(modifier: Modifier = Modifier) {
    val pagerState = rememberPagerState(pageCount = { HOME_BANNERS.size })

    LaunchedEffect(pagerState) {
        while (true) {
            delay(4000)
            val next = (pagerState.currentPage + 1) % HOME_BANNERS.size
            pagerState.animateScrollToPage(next)
        }
    }

    Box(modifier = modifier.fillMaxWidth()) {
        HorizontalPager(state = pagerState, modifier = Modifier.fillMaxWidth()) { page ->
            val banner = HOME_BANNERS[page]
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(2.25f)
                    .padding(horizontal = MintSpacing.md)
                    .clip(MaterialTheme.shapes.large),
            ) {
                NetworkImage(
                    url = banner.imageUrl,
                    contentDescription = banner.title,
                    modifier = Modifier.fillMaxSize(),
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(Color.Transparent, Color.Transparent, Color.Black.copy(alpha = 0.6f)),
                            ),
                        ),
                )
                Column(modifier = Modifier.align(Alignment.BottomStart).padding(MintSpacing.md)) {
                    Text(
                        text = banner.title,
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = Color.White,
                    )
                }
            }
        }

        Row(modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = MintSpacing.sm)) {
            repeat(HOME_BANNERS.size) { index ->
                val selected = pagerState.currentPage == index
                Box(
                    modifier = Modifier
                        .padding(horizontal = 3.dp)
                        .size(if (selected) 8.dp else 6.dp)
                        .clip(RoundedCornerShape(50))
                        .background(if (selected) MaterialTheme.colorScheme.primary else Color.White.copy(alpha = 0.6f)),
                )
            }
        }
    }
}
