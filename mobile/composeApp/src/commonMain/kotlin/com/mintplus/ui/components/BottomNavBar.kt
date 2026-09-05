package com.mintplus.ui.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.mintplus.ui.navigation.Screen

@Composable
fun MintBottomNavBar(current: Screen, onSelect: (Screen) -> Unit) {
    NavigationBar {
        NavigationBarItem(
            selected = current is Screen.Home,
            onClick = { onSelect(Screen.Home) },
            icon = { Icon(Icons.Filled.Home, contentDescription = "Home") },
            label = { Text("Home") },
        )
        NavigationBarItem(
            selected = current is Screen.Search,
            onClick = { onSelect(Screen.Search) },
            icon = { Icon(Icons.Filled.Search, contentDescription = "Search") },
            label = { Text("Search") },
        )
        NavigationBarItem(
            selected = current is Screen.Orders,
            onClick = { onSelect(Screen.Orders) },
            icon = { Icon(Icons.Filled.Receipt, contentDescription = "Orders") },
            label = { Text("Orders") },
        )
        NavigationBarItem(
            selected = current is Screen.Account,
            onClick = { onSelect(Screen.Account) },
            icon = { Icon(Icons.Filled.Person, contentDescription = "Account") },
            label = { Text("Account") },
        )
    }
}
