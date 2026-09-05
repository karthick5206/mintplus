package com.mintplus.ui.navigation

sealed interface Screen {
    data object Splash : Screen
    data object Signin : Screen
    data object Signup : Screen
    data class Otp(val mobile: String, val purpose: String) : Screen
    data object Home : Screen
    data class ProductList(val categoryId: String?, val title: String) : Screen
    data class ProductDetail(val productId: String) : Screen
    data object Cart : Screen
    data object Checkout : Screen
    data class OrderConfirmation(val orderId: String) : Screen
}
