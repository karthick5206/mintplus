package com.mintplus.ui.screens.account

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Image
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.mintplus.shared.viewmodel.ContactViewModel
import com.mintplus.shared.viewmodel.MAX_CONTACT_IMAGES
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.components.MintTextField
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.components.SecondaryButton
import com.mintplus.ui.platform.rememberImagePicker
import com.mintplus.ui.theme.LocalMintExtendedColors
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ContactUsScreen(onBack: () -> Unit, orderId: String? = null) {
    // Keyed by orderId (like OrderDetailScreen/ProductDetailScreen) so Koin doesn't hand back a
    // stale ViewModel -- e.g. an already-sent state -- when navigating here again for a
    // different order.
    val viewModel: ContactViewModel =
        koinViewModel(key = "contact-us-${orderId ?: "general"}", parameters = { parametersOf(orderId) })
    val uiState by viewModel.uiState.collectAsState()
    val pickImages = rememberImagePicker()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Contact us") },
                navigationIcon = {
                    IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
            )
        },
    ) { padding ->
        if (uiState.isSent) {
            Box(modifier = Modifier.padding(padding).fillMaxSize(), contentAlignment = Alignment.Center) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.padding(MintSpacing.lg),
                ) {
                    Icon(
                        Icons.Filled.CheckCircle,
                        contentDescription = null,
                        tint = LocalMintExtendedColors.current.success,
                        modifier = Modifier.size(56.dp),
                    )
                    Text(
                        "Message sent!",
                        style = MaterialTheme.typography.titleLarge,
                        modifier = Modifier.padding(top = MintSpacing.md),
                    )
                    Text(
                        "We've received your message and will get back to you soon.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(top = MintSpacing.xs, bottom = MintSpacing.lg),
                    )
                    SecondaryButton(text = "Send another message", onClick = { viewModel.sendAnother() })
                }
            }
        } else {
            Column(
                modifier = Modifier.padding(padding).fillMaxSize().padding(MintSpacing.md),
                verticalArrangement = Arrangement.spacedBy(MintSpacing.md),
            ) {
                Text(
                    "Have a question or need help with an order? Send us a message and we'll get back to you.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                MintTextField(value = uiState.name, onValueChange = viewModel::setName, label = "Your name")
                MintTextField(
                    value = uiState.email,
                    onValueChange = viewModel::setEmail,
                    label = "Your email",
                    keyboardType = KeyboardType.Email,
                )
                MintTextField(
                    value = uiState.message,
                    onValueChange = viewModel::setMessage,
                    label = "How can we help?",
                    singleLine = false,
                )

                Column(verticalArrangement = Arrangement.spacedBy(MintSpacing.xs)) {
                    Text(
                        "Photos (optional) — e.g. a damaged product",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    uiState.images.forEachIndexed { index, image ->
                        Card(shape = MaterialTheme.shapes.small) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(horizontal = MintSpacing.sm, vertical = MintSpacing.xs),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Filled.Image, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                Text(
                                    image.filename,
                                    style = MaterialTheme.typography.bodySmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f).padding(horizontal = MintSpacing.sm),
                                )
                                IconButton(onClick = { viewModel.removeImage(index) }) {
                                    Icon(Icons.Filled.Close, contentDescription = "Remove")
                                }
                            }
                        }
                    }
                    if (uiState.images.size < MAX_CONTACT_IMAGES) {
                        SecondaryButton(text = "+ Add photos", onClick = { pickImages { viewModel.addImages(it) } })
                    }
                }

                uiState.errorMessage?.let { ErrorMessage(it) }
                PrimaryButton(text = "Send message", isLoading = uiState.isSubmitting, onClick = { viewModel.submit() })
            }
        }
    }
}
