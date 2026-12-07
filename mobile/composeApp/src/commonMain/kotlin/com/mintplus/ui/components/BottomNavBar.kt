package com.mintplus.ui.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Receipt
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarDefaults
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.foundation.layout.Column
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import com.mintplus.shared.data.CartRepository
import com.mintplus.shared.domain.CartSummary
import com.mintplus.ui.navigation.Screen
import org.koin.compose.koinInject

/**
 * Home · Search · Cart · Orders · Account. Cart isn't a tab root (it opens as a pushed screen with
 * a back arrow, as before), but it lives here with a live item-count badge so the cart is always
 * one tap away instead of only behind the Home app bar icon.
 */
@Composable
fun MintBottomNavBar(current: Screen, onSelect: (Screen) -> Unit, onCartClick: () -> Unit) {
    val cartRepository = koinInject<CartRepository>()
    val cart by cartRepository.cartSummary.collectAsState(initial = CartSummary(emptyList()))

    val itemColors = NavigationBarItemDefaults.colors(
        selectedIconColor = MaterialTheme.colorScheme.primary,
        selectedTextColor = MaterialTheme.colorScheme.primary,
        indicatorColor = MaterialTheme.colorScheme.primaryContainer,
        unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
        unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    val labelStyle = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold)

    @Composable
    fun androidx.compose.foundation.layout.RowScope.Tab(
        selected: Boolean,
        label: String,
        filled: ImageVector,
        outlined: ImageVector,
        badge: Int = 0,
        onClick: () -> Unit,
    ) {
        NavigationBarItem(
            selected = selected,
            onClick = onClick,
            icon = {
                val icon = @Composable { Icon(if (selected) filled else outlined, contentDescription = label) }
                if (badge > 0) {
                    BadgedBox(badge = {
                        Badge(containerColor = MaterialTheme.colorScheme.secondary) {
                            Text(if (badge > 99) "99+" else badge.toString())
                        }
                    }) { icon() }
                } else {
                    icon()
                }
            },
            label = { Text(label, style = labelStyle) },
            colors = itemColors,
        )
    }

    Column {
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
        NavigationBar(
            containerColor = MaterialTheme.colorScheme.surface,
            tonalElevation = androidx.compose.ui.unit.Dp(0f),
            windowInsets = NavigationBarDefaults.windowInsets,
        ) {
            Tab(current is Screen.Home, "Home", Icons.Filled.Home, Icons.Outlined.Home) { onSelect(Screen.Home) }
            Tab(current is Screen.Search, "Search", Icons.Filled.Search, Icons.Filled.Search) { onSelect(Screen.Search) }
            Tab(false, "Cart", Icons.Filled.ShoppingCart, Icons.Outlined.ShoppingCart, badge = cart.itemCount) { onCartClick() }
            Tab(current is Screen.Orders, "Orders", Icons.Filled.Receipt, Icons.Outlined.Receipt) { onSelect(Screen.Orders) }
            Tab(current is Screen.Account, "Account", Icons.Filled.Person, Icons.Outlined.Person) { onSelect(Screen.Account) }
        }
    }
}
