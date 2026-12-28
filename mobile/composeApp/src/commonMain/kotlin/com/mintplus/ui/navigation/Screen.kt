package com.mintplus.ui.navigation

sealed interface Screen {
    data object Splash : Screen
    data class AppUpdate(val minVersion: String) : Screen
    data object BiometricLock : Screen
    data object Signin : Screen
    data object Signup : Screen
    data object ForgotPassword : Screen
    data class Otp(val email: String, val purpose: String) : Screen
    data class NewPassword(val email: String, val code: String) : Screen

    // Bottom-nav tab roots
    data object Home : Screen
    data object Search : Screen
    data object Orders : Screen
    data object Account : Screen

    data object CategoryList : Screen
    data class ProductList(val categoryId: String?, val title: String) : Screen
    data class ProductDetail(val productId: String) : Screen
    data class Store(val slug: String, val title: String) : Screen
    data object Cart : Screen
    data object Checkout : Screen
    data class OrderConfirmation(val orderId: String) : Screen
    data class OrderDetail(val orderId: String) : Screen

    data object Profile : Screen
    data object AddressList : Screen
    data class AddEditAddress(val addressId: String?) : Screen
    data object Wishlist : Screen
    data object Refer : Screen
    data object Help : Screen
    data class HelpContent(val topic: String) : Screen
    data class ContactUs(val orderId: String? = null) : Screen
}

val Screen.isTabRoot: Boolean
    get() = this is Screen.Home || this is Screen.Search || this is Screen.Orders || this is Screen.Account
