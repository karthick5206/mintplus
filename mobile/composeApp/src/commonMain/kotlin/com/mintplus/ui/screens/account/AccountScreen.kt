package com.mintplus.ui.screens.account

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.PrivacyTip
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.shared.network.dto.AccountMenuDto
import com.mintplus.shared.viewmodel.AccountViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

private data class LegalLink(val topic: String, val icon: ImageVector)

private val LEGAL_LINKS = listOf(
    LegalLink("About us", Icons.Filled.Info),
    LegalLink("Privacy policy", Icons.Filled.PrivacyTip),
    LegalLink("Terms & conditions", Icons.Filled.Description),
    LegalLink("Refund policy", Icons.Filled.Replay),
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountScreen(
    onMenuSelected: (String) -> Unit,
    onStaticPageSelected: (String) -> Unit,
    onLoggedOut: () -> Unit,
    viewModel: AccountViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()
    var showDeleteConfirm by remember { mutableStateOf(false) }

    LaunchedEffect(uiState.loggedOut) {
        if (uiState.loggedOut) onLoggedOut()
    }

    if (showDeleteConfirm) {
        AlertDialog(
            onDismissRequest = { showDeleteConfirm = false },
            title = { Text("Delete your account?") },
            text = { Text("Your profile, saved addresses, and wishlist will be permanently removed. This cannot be undone.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        showDeleteConfirm = false
                        viewModel.deleteAccount()
                    },
                ) {
                    Text("Delete", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { showDeleteConfirm = false }) { Text("Cancel") }
            },
        )
    }

    Scaffold(topBar = { TopAppBar(title = { Text("Account") }) }) { padding ->
        LazyColumn(
            modifier = Modifier.padding(padding).fillMaxSize(),
            contentPadding = androidx.compose.foundation.layout.PaddingValues(MintSpacing.md),
        ) {
            item {
                Card(shape = MaterialTheme.shapes.medium, elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)) {
                    Row(modifier = Modifier.fillMaxWidth().padding(MintSpacing.md), verticalAlignment = Alignment.CenterVertically) {
                        val initial = uiState.customer?.name?.trim()?.firstOrNull()?.uppercaseChar()?.toString() ?: "?"
                        Box(
                            modifier = Modifier
                                .size(52.dp)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.primaryContainer),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                initial,
                                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                            )
                        }
                        Column(modifier = Modifier.padding(start = MintSpacing.md)) {
                            Text(uiState.customer?.name.orEmpty(), style = MaterialTheme.typography.titleMedium)
                            Text(uiState.customer?.email.orEmpty(), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(
                                "Referral code: ${uiState.customer?.referralCode.orEmpty()}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.padding(top = 2.dp),
                            )
                        }
                    }
                }
            }
            items(uiState.menus) { menu ->
                AccountMenuRow(menu, onClick = { onMenuSelected(menu.menuCode) })
            }
            item { HorizontalDivider(modifier = Modifier.padding(vertical = MintSpacing.xs)) }
            items(LEGAL_LINKS) { link ->
                ListItem(
                    headlineContent = { Text(link.topic.replaceFirstChar { it.uppercase() }) },
                    leadingContent = { Icon(link.icon, contentDescription = null) },
                    trailingContent = { Icon(Icons.Filled.ChevronRight, contentDescription = null) },
                    colors = ListItemDefaults.colors(containerColor = androidx.compose.ui.graphics.Color.Transparent),
                    modifier = Modifier.clickable { onStaticPageSelected(link.topic) },
                )
            }
            item { HorizontalDivider(modifier = Modifier.padding(vertical = MintSpacing.xs)) }
            item {
                ListItem(
                    headlineContent = { Text("Log out") },
                    leadingContent = { Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null) },
                    colors = ListItemDefaults.colors(containerColor = androidx.compose.ui.graphics.Color.Transparent),
                    modifier = Modifier.clickable { viewModel.logout() },
                )
            }
            item {
                ListItem(
                    headlineContent = { Text("Delete my account", color = MaterialTheme.colorScheme.error) },
                    leadingContent = {
                        if (uiState.isDeletingAccount) {
                            CircularProgressIndicator(modifier = Modifier.size(24.dp), strokeWidth = 2.dp)
                        } else {
                            Icon(Icons.Filled.DeleteForever, contentDescription = null, tint = MaterialTheme.colorScheme.error)
                        }
                    },
                    colors = ListItemDefaults.colors(containerColor = androidx.compose.ui.graphics.Color.Transparent),
                    modifier = Modifier.clickable(enabled = !uiState.isDeletingAccount) { showDeleteConfirm = true },
                )
            }
            uiState.errorMessage?.let { message ->
                item { ErrorMessage(message) }
            }
        }
    }
}

@Composable
private fun AccountMenuRow(menu: AccountMenuDto, onClick: () -> Unit) {
    ListItem(
        headlineContent = { Text(menu.menuName) },
        trailingContent = { Icon(Icons.Filled.ChevronRight, contentDescription = null) },
        colors = ListItemDefaults.colors(containerColor = androidx.compose.ui.graphics.Color.Transparent),
        modifier = Modifier.clickable(onClick = onClick),
    )
}
