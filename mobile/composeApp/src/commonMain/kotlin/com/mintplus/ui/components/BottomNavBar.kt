package com.mintplus.ui.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarDefaults
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.font.FontWeight
import com.mintplus.ui.navigation.Screen

@Composable
fun MintBottomNavBar(current: Screen, onSelect: (Screen) -> Unit) {
    val itemColors = NavigationBarItemDefaults.colors(
        selectedIconColor = MaterialTheme.colorScheme.primary,
        selectedTextColor = MaterialTheme.colorScheme.primary,
        indicatorColor = MaterialTheme.colorScheme.primaryContainer,
        unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
        unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    val labelStyle = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold)

    NavigationBar(
        containerColor = MaterialTheme.colorScheme.surface,
        windowInsets = NavigationBarDefaults.windowInsets,
    ) {
        NavigationBarItem(
            selected = current is Screen.Home,
            onClick = { onSelect(Screen.Home) },
            icon = { Icon(Icons.Filled.Home, contentDescription = "Home") },
            label = { Text("Home", style = labelStyle) },
            colors = itemColors,
        )
        NavigationBarItem(
            selected = current is Screen.Search,
            onClick = { onSelect(Screen.Search) },
            icon = { Icon(Icons.Filled.Search, contentDescription = "Search") },
            label = { Text("Search", style = labelStyle) },
            colors = itemColors,
        )
        NavigationBarItem(
            selected = current is Screen.Orders,
            onClick = { onSelect(Screen.Orders) },
            icon = { Icon(Icons.Filled.Receipt, contentDescription = "Orders") },
            label = { Text("Orders", style = labelStyle) },
            colors = itemColors,
        )
        NavigationBarItem(
            selected = current is Screen.Account,
            onClick = { onSelect(Screen.Account) },
            icon = { Icon(Icons.Filled.Person, contentDescription = "Account") },
            label = { Text("Account", style = labelStyle) },
            colors = itemColors,
        )
    }
}
