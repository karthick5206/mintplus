package com.mintplus.ui.screens.account

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import com.mintplus.shared.network.dto.AccountMenuDto
import com.mintplus.shared.viewmodel.AccountViewModel
import com.mintplus.ui.theme.MintSpacing
import org.koin.compose.viewmodel.koinViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountScreen(
    onMenuSelected: (String) -> Unit,
    onLoggedOut: () -> Unit,
    viewModel: AccountViewModel = koinViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()

    LaunchedEffect(uiState.loggedOut) {
        if (uiState.loggedOut) onLoggedOut()
    }

    Scaffold(topBar = { TopAppBar(title = { Text("Account") }) }) { padding ->
        LazyColumn(modifier = Modifier.padding(padding).fillMaxSize()) {
            item {
                Column(modifier = Modifier.fillMaxWidth().padding(MintSpacing.md)) {
                    Text(uiState.customer?.name.orEmpty(), style = MaterialTheme.typography.titleLarge)
                    Text(uiState.customer?.mobile.orEmpty(), style = MaterialTheme.typography.bodyMedium)
                    Text(
                        "Referral code: ${uiState.customer?.referralCode.orEmpty()}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                HorizontalDivider()
            }
            items(uiState.menus) { menu -> AccountMenuRow(menu, onClick = { onMenuSelected(menu.menuCode) }) }
            item {
                ListItem(
                    headlineContent = { Text("Log out") },
                    leadingContent = { Icon(Icons.Filled.Logout, contentDescription = null) },
                    modifier = Modifier.clickable { viewModel.logout() },
                )
            }
        }
    }
}

@Composable
private fun AccountMenuRow(menu: AccountMenuDto, onClick: () -> Unit) {
    ListItem(
        headlineContent = { Text(menu.menuName) },
        trailingContent = { Icon(Icons.Filled.ChevronRight, contentDescription = null) },
        modifier = Modifier.clickable(onClick = onClick),
    )
}
