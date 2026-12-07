package com.mintplus.ui.screens.account

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.PrivacyTip
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.network.dto.AccountMenuDto
import com.mintplus.shared.viewmodel.AccountViewModel
import com.mintplus.ui.components.ErrorMessage
import com.mintplus.ui.platform.BiometricResult
import com.mintplus.ui.platform.rememberBiometricAuthenticator
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.koinInject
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
    val sessionStore = koinInject<SessionStore>()
    val authenticate = rememberBiometricAuthenticator()
    var biometricUnlockEnabled by remember { mutableStateOf(sessionStore.biometricUnlockEnabled) }
    var biometricError by remember { mutableStateOf<String?>(null) }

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

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Account", style = MaterialTheme.typography.titleLarge) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface),
                // Tab root: App.kt's Scaffold already pads for the status bar.
                windowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            )
        },
    ) { padding ->
        LazyColumn(
            modifier = Modifier.padding(padding).fillMaxSize().background(MaterialTheme.colorScheme.background),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(12.dp),
        ) {
            item { ProfileHeaderCard(name = uiState.customer?.name, email = uiState.customer?.email, referralCode = uiState.customer?.referralCode) }

            item {
                GroupedCard {
                    ListItem(
                        headlineContent = { Text("Unlock with biometrics") },
                        supportingContent = { Text("Use your fingerprint, face, or screen lock to open the app") },
                        leadingContent = { Icon(Icons.Filled.Fingerprint, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant) },
                        trailingContent = {
                            Switch(
                                checked = biometricUnlockEnabled,
                                onCheckedChange = { turnOn ->
                                    if (!turnOn) {
                                        biometricUnlockEnabled = false
                                        sessionStore.biometricUnlockEnabled = false
                                        biometricError = null
                                        return@Switch
                                    }
                                    authenticate("Enable biometric unlock") { result ->
                                        when (result) {
                                            BiometricResult.Success -> {
                                                biometricUnlockEnabled = true
                                                sessionStore.biometricUnlockEnabled = true
                                                biometricError = null
                                            }
                                            BiometricResult.NotAvailable ->
                                                biometricError = "Set up a fingerprint, face, or screen lock on your device first"
                                            BiometricResult.Cancelled -> Unit
                                            is BiometricResult.Failed -> biometricError = result.message
                                        }
                                    }
                                },
                            )
                        },
                        colors = ListItemDefaults.colors(containerColor = Color.Transparent),
                    )
                    biometricError?.let {
                        Text(
                            it,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.error,
                            modifier = Modifier.padding(start = MintSpacing.md, end = MintSpacing.md, bottom = MintSpacing.sm),
                        )
                    }
                }
            }

            item {
                GroupedCard {
                    uiState.menus.forEachIndexed { index, menu ->
                        AccountMenuRow(menu, onClick = { onMenuSelected(menu.menuCode) })
                        if (index != uiState.menus.lastIndex) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f))
                    }
                }
            }

            item {
                GroupedCard {
                    LEGAL_LINKS.forEachIndexed { index, link ->
                        ListItem(
                            headlineContent = { Text(link.topic) },
                            leadingContent = { Icon(link.icon, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant) },
                            trailingContent = { Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.outline) },
                            colors = ListItemDefaults.colors(containerColor = Color.Transparent),
                            modifier = Modifier.clickable { onStaticPageSelected(link.topic) },
                        )
                        if (index != LEGAL_LINKS.lastIndex) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f))
                    }
                }
            }

            item {
                GroupedCard {
                    ListItem(
                        headlineContent = { Text("Log out") },
                        leadingContent = { Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant) },
                        colors = ListItemDefaults.colors(containerColor = Color.Transparent),
                        modifier = Modifier.clickable { viewModel.logout() },
                    )
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f))
                    ListItem(
                        headlineContent = { Text("Delete my account", color = MaterialTheme.colorScheme.error) },
                        leadingContent = {
                            if (uiState.isDeletingAccount) {
                                CircularProgressIndicator(modifier = Modifier.size(24.dp), strokeWidth = 2.dp)
                            } else {
                                Icon(Icons.Filled.DeleteForever, contentDescription = null, tint = MaterialTheme.colorScheme.error)
                            }
                        },
                        colors = ListItemDefaults.colors(containerColor = Color.Transparent),
                        modifier = Modifier.clickable(enabled = !uiState.isDeletingAccount) { showDeleteConfirm = true },
                    )
                }
            }

            uiState.errorMessage?.let { message ->
                item { ErrorMessage(message) }
            }
        }
    }
}

@Composable
private fun ProfileHeaderCard(name: String?, email: String?, referralCode: String?) {
    Card(
        shape = MaterialTheme.shapes.medium,
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    ) {
        Box(
            modifier = Modifier.fillMaxWidth().background(
                androidx.compose.ui.graphics.Brush.linearGradient(
                    listOf(com.mintplus.ui.theme.LocalMintExtendedColors.current.logoTile, MaterialTheme.colorScheme.primary),
                ),
            ),
        ) {
            Row(modifier = Modifier.fillMaxWidth().padding(MintSpacing.lg), verticalAlignment = Alignment.CenterVertically) {
                val initial = name?.trim()?.firstOrNull()?.uppercaseChar()?.toString() ?: "?"
                Box(
                    modifier = Modifier
                        .size(56.dp)
                        .clip(CircleShape)
                        .background(Color.White.copy(alpha = 0.22f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        initial,
                        style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                        color = Color.White,
                    )
                }
                Column(modifier = Modifier.padding(start = MintSpacing.md)) {
                    Text(name.orEmpty(), style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold), color = Color.White)
                    Text(email.orEmpty(), style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.85f))
                    if (!referralCode.isNullOrBlank()) {
                        Box(
                            modifier = Modifier
                                .padding(top = MintSpacing.xs)
                                .clip(MaterialTheme.shapes.extraSmall)
                                .background(Color.White.copy(alpha = 0.18f))
                                .padding(horizontal = 8.dp, vertical = 3.dp),
                        ) {
                            Text("Referral: $referralCode", style = MaterialTheme.typography.labelSmall, color = Color.White)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun GroupedCard(content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    androidx.compose.material3.Surface(
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(content = content)
    }
}

@Composable
private fun AccountMenuRow(menu: AccountMenuDto, onClick: () -> Unit) {
    ListItem(
        headlineContent = { Text(menu.menuName) },
        trailingContent = { Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.outline) },
        colors = ListItemDefaults.colors(containerColor = Color.Transparent),
        modifier = Modifier.clickable(onClick = onClick),
    )
}
