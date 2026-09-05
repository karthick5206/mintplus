package com.mintplus.ui

import androidx.compose.runtime.Composable
import com.mintplus.ui.navigation.Screen
import com.mintplus.ui.navigation.rememberNavigator
import com.mintplus.ui.screens.auth.OtpScreen
import com.mintplus.ui.screens.auth.SigninScreen
import com.mintplus.ui.screens.auth.SignupScreen
import com.mintplus.ui.screens.auth.SplashScreen
import com.mintplus.ui.screens.cart.CartScreen
import com.mintplus.ui.screens.checkout.CheckoutScreen
import com.mintplus.ui.screens.checkout.OrderConfirmationScreen
import com.mintplus.ui.screens.home.HomeScreen
import com.mintplus.ui.screens.product.ProductDetailScreen
import com.mintplus.ui.screens.product.ProductListScreen
import com.mintplus.ui.theme.MintTheme

@Composable
fun App() {
    MintTheme {
        val navigator = rememberNavigator(Screen.Splash)

        when (val screen = navigator.current) {
            is Screen.Splash -> SplashScreen(
                onNavigateHome = { navigator.replaceAll(Screen.Home) },
                onNavigateSignin = { navigator.replaceAll(Screen.Signin) },
            )

            is Screen.Signin -> SigninScreen(
                onOtpRequested = { mobile -> navigator.push(Screen.Otp(mobile, "LOGIN")) },
                onNavigateSignup = { navigator.push(Screen.Signup) },
            )

            is Screen.Signup -> SignupScreen(
                onOtpRequested = { mobile -> navigator.push(Screen.Otp(mobile, "SIGNUP")) },
                onNavigateSignin = { navigator.push(Screen.Signin) },
            )

            is Screen.Otp -> OtpScreen(
                mobile = screen.mobile,
                purpose = screen.purpose,
                onVerified = { navigator.replaceAll(Screen.Home) },
            )

            is Screen.Home -> HomeScreen(
                onSearchClick = { navigator.push(Screen.ProductList(categoryId = null, title = "Search results")) },
                onCartClick = { navigator.push(Screen.Cart) },
                onCategoryClick = { category -> navigator.push(Screen.ProductList(category.id, category.name)) },
                onProductClick = { productId -> navigator.push(Screen.ProductDetail(productId)) },
            )

            is Screen.ProductList -> ProductListScreen(
                categoryId = screen.categoryId,
                title = screen.title,
                onBack = { navigator.pop() },
                onProductClick = { productId -> navigator.push(Screen.ProductDetail(productId)) },
            )

            is Screen.ProductDetail -> ProductDetailScreen(
                productId = screen.productId,
                onBack = { navigator.pop() },
                onGoToCart = { navigator.push(Screen.Cart) },
            )

            is Screen.Cart -> CartScreen(
                onBack = { navigator.pop() },
                onCheckout = { navigator.push(Screen.Checkout) },
            )

            is Screen.Checkout -> CheckoutScreen(
                onBack = { navigator.pop() },
                onOrderPlaced = { orderId -> navigator.replaceAll(Screen.OrderConfirmation(orderId)) },
            )

            is Screen.OrderConfirmation -> OrderConfirmationScreen(
                orderId = screen.orderId,
                onContinueShopping = { navigator.replaceAll(Screen.Home) },
            )
        }
    }
}
