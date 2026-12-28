package com.mintplus.ui.screens.store

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.outlined.PhotoCamera
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.VendorDto
import com.mintplus.shared.viewmodel.StoreViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.FullScreenLoading
import com.mintplus.ui.components.ProductCard
import com.mintplus.ui.components.SectionHeader
import com.mintplus.ui.screens.home.SellerAvatar
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

private val WhatsAppGreen = Color(0xFF1E8E3E)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun StoreScreen(
    slug: String,
    title: String,
    onBack: () -> Unit,
    onProductClick: (String) -> Unit,
    openUrl: (String) -> Unit,
) {
    // Keyed per seller so opening a second shop doesn't reuse the first one's cached ViewModel.
    val viewModel: StoreViewModel = koinViewModel(key = "store-$slug", parameters = { parametersOf(slug) })
    val uiState by viewModel.uiState.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(uiState.vendor?.name ?: title) },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { padding ->
        val vendor = uiState.vendor
        when {
            uiState.isLoading && vendor == null -> FullScreenLoading(Modifier.padding(padding))
            vendor == null -> ErrorMessage(uiState.errorMessage ?: "This shop isn't available right now.", Modifier.padding(padding))
            else -> LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier.padding(padding).fillMaxSize(),
                contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 12.dp, bottom = 24.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                item(span = { GridItemSpan(maxLineSpan) }) {
                    StoreHero(vendor, openUrl)
                }
                if (uiState.sections.isEmpty()) {
                    item(span = { GridItemSpan(maxLineSpan) }) {
                        Text("This seller's products will appear here soon.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(24.dp))
                    }
                }
                uiState.sections.forEach { section ->
                    item(span = { GridItemSpan(maxLineSpan) }) {
                        SectionHeader(title = section.title, modifier = Modifier.padding(top = 8.dp))
                    }
                    items(section.products, key = { it.id }) { product ->
                        ProductCard(product = product, onClick = { onProductClick(product.id) })
                    }
                }
            }
        }
    }
}

@Composable
private fun StoreHero(vendor: VendorDto, openUrl: (String) -> Unit) {
    Surface(
        shape = RoundedCornerShape(20.dp),
        color = MaterialTheme.colorScheme.surface,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.padding(20.dp),
        ) {
            SellerAvatar(vendor, size = 104)
            Text(
                vendor.name,
                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = 12.dp),
            )
            vendor.tagline?.takeIf { it.isNotBlank() }?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.primary,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
            vendor.about?.takeIf { it.isNotBlank() }?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(top = 10.dp),
                )
            }
            val whatsapp = vendor.whatsapp?.filter { it.isDigit() }?.takeLast(10)?.takeIf { it.length == 10 }
            val instagram = vendor.instagram?.trim()?.removePrefix("@")?.takeIf { it.isNotBlank() }
            if (whatsapp != null || instagram != null) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(top = 16.dp),
                ) {
                    whatsapp?.let { number ->
                        Button(
                            onClick = { openUrl("https://wa.me/91$number") },
                            colors = ButtonDefaults.buttonColors(containerColor = WhatsAppGreen, contentColor = Color.White),
                        ) {
                            Icon(Icons.AutoMirrored.Outlined.Chat, contentDescription = null, modifier = Modifier.size(18.dp))
                            Text("WhatsApp", modifier = Modifier.padding(start = 8.dp))
                        }
                    }
                    instagram?.let { handle ->
                        OutlinedButton(onClick = { openUrl("https://instagram.com/$handle") }) {
                            Icon(Icons.Outlined.PhotoCamera, contentDescription = null, modifier = Modifier.size(18.dp))
                            Text("@$handle", modifier = Modifier.padding(start = 8.dp))
                        }
                    }
                }
            }
        }
    }
}
