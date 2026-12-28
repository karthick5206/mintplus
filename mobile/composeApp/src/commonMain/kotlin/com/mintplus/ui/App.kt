package com.mintplus.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.backhandler.BackHandler
import androidx.lifecycle.viewmodel.compose.LocalViewModelStoreOwner
import com.mintplus.shared.data.SessionStore
import com.mintplus.ui.components.MintBottomNavBar
import com.mintplus.ui.navigation.Screen
import com.mintplus.ui.navigation.isTabRoot
import com.mintplus.ui.navigation.rememberNavigator
import com.mintplus.ui.platform.rememberShareTextLauncher
import com.mintplus.ui.platform.rememberUrlOpener
import com.mintplus.ui.screens.store.StoreScreen
import com.mintplus.ui.screens.account.AccountScreen
import com.mintplus.ui.screens.account.AddEditAddressScreen
import com.mintplus.ui.screens.account.AddressListScreen
import com.mintplus.ui.screens.account.ContactUsScreen
import com.mintplus.ui.screens.account.HelpContentScreen
import com.mintplus.ui.screens.account.HelpScreen
import com.mintplus.ui.screens.account.ProfileScreen
import com.mintplus.ui.screens.account.ReferScreen
import com.mintplus.ui.screens.account.WishlistScreen
import com.mintplus.ui.screens.auth.AppUpdateScreen
import com.mintplus.ui.screens.auth.BiometricLockScreen
import com.mintplus.ui.screens.auth.ForgotPasswordScreen
import com.mintplus.ui.screens.auth.NewPasswordScreen
import com.mintplus.ui.screens.auth.OtpScreen
import com.mintplus.ui.screens.auth.SigninScreen
import com.mintplus.ui.screens.auth.SignupScreen
import com.mintplus.ui.screens.auth.SplashScreen
import com.mintplus.ui.screens.cart.CartScreen
import com.mintplus.ui.screens.checkout.CheckoutScreen
import com.mintplus.ui.screens.checkout.OrderConfirmationScreen
import com.mintplus.ui.screens.home.CategoryListScreen
import com.mintplus.ui.screens.home.HomeScreen
import com.mintplus.ui.screens.orders.OrderDetailScreen
import com.mintplus.ui.screens.orders.OrdersListScreen
import com.mintplus.ui.screens.product.ProductDetailScreen
import com.mintplus.ui.screens.product.ProductListScreen
import com.mintplus.ui.screens.product.SearchScreen
import com.mintplus.ui.theme.MintTheme
import org.koin.compose.koinInject

private val ACCOUNT_MENU_ROUTES = mapOf(
    "MY_ORDERS" to Screen.Orders,
    "WISHLIST" to Screen.Wishlist,
    "ADDRESSES" to Screen.AddressList,
    "PROFILE" to Screen.Profile,
    "REFER_FRIEND" to Screen.Refer,
    "HELP_SUPPORT" to Screen.Help,
)

@OptIn(ExperimentalComposeUiApi::class)
@Composable
fun App() {
    MintTheme {
        val navigator = rememberNavigator(Screen.Splash)
        val shareText = rememberShareTextLauncher()
        val openUrl = rememberUrlOpener()
        val screen = navigator.current
        val viewModelStoreOwner = LocalViewModelStoreOwner.current
        val sessionStore = koinInject<SessionStore>()

        // Every screen's ViewModel is a Koin singleton scoped to this shared store, so its cached
        // state (addresses, orders, wishlist, ...) otherwise survives a logout/login as a different
        // account. Clearing the store at every session boundary forces fresh instances -- and fresh
        // fetches -- for the next session, rather than showing stale data from the previous one.
        fun resetSessionScopedState() {
            viewModelStoreOwner?.viewModelStore?.clear()
        }

        // The custom Navigator's back stack is app-level state Compose has no way to know about
        // on its own, so without this the system back gesture/button falls through to the
        // Activity's default behavior (exit the app) instead of navigating within the app.
        // Two cases: a pushed screen (e.g. product detail) pops to whatever came before it; a
        // bottom-nav tab root (Search/Orders/Account) goes to Home first rather than exiting
        // straight away -- only Home itself (and Splash/Signin) fall through to the system
        // default, matching how Amazon/Flipkart-style apps treat their tab roots.
        val onNonHomeTabRoot = screen.isTabRoot && screen !is Screen.Home
        BackHandler(enabled = navigator.canGoBack || onNonHomeTabRoot) {
            if (navigator.canGoBack) navigator.pop() else navigator.switchTab(Screen.Home)
        }

        Scaffold(
            bottomBar = {
                if (screen.isTabRoot) {
                    MintBottomNavBar(
                        current = screen,
                        onSelect = { navigator.switchTab(it) },
                        onCartClick = { navigator.push(Screen.Cart) },
                    )
                }
            },
        ) { padding ->
            Box(modifier = Modifier.fillMaxSize()) {
                Column(modifier = if (screen.isTabRoot) Modifier.padding(padding) else Modifier) {
                    when (screen) {
                        is Screen.Splash -> SplashScreen(
                            onNavigateHome = {
                                if (sessionStore.biometricUnlockEnabled) navigator.replaceAll(Screen.BiometricLock)
                                else navigator.replaceAll(Screen.Home)
                            },
                            onNavigateSignin = { navigator.replaceAll(Screen.Signin) },
                            onForceUpdate = { minVersion -> navigator.replaceAll(Screen.AppUpdate(minVersion)) },
                        )

                        is Screen.AppUpdate -> AppUpdateScreen(
                            minVersion = screen.minVersion,
                            onUpdateClick = { openUrl("https://play.google.com/store/apps/details?id=com.mintplus") },
                        )

                        is Screen.BiometricLock -> BiometricLockScreen(
                            onUnlocked = { navigator.replaceAll(Screen.Home) },
                            onSignOut = {
                                resetSessionScopedState()
                                sessionStore.clear()
                                navigator.replaceAll(Screen.Signin)
                            },
                        )

                        is Screen.Signin -> SigninScreen(
                            onLoggedIn = { resetSessionScopedState(); navigator.replaceAll(Screen.Home) },
                            onNavigateSignup = { navigator.push(Screen.Signup) },
                            onForgotPassword = { navigator.push(Screen.ForgotPassword) },
                        )

                        is Screen.Signup -> SignupScreen(
                            onOtpRequested = { email -> navigator.push(Screen.Otp(email, "SIGNUP")) },
                            onNavigateSignin = { navigator.push(Screen.Signin) },
                        )

                        is Screen.ForgotPassword -> ForgotPasswordScreen(
                            onOtpRequested = { email -> navigator.push(Screen.Otp(email, "RESET_PASSWORD")) },
                        )

                        is Screen.Otp -> OtpScreen(
                            email = screen.email,
                            purpose = screen.purpose,
                            onVerified = { resetSessionScopedState(); navigator.replaceAll(Screen.Home) },
                            onResetPasswordCodeEntered = { code -> navigator.push(Screen.NewPassword(screen.email, code)) },
                        )

                        is Screen.NewPassword -> NewPasswordScreen(
                            code = screen.code,
                            onDone = { resetSessionScopedState(); navigator.replaceAll(Screen.Home) },
                        )

                        is Screen.Home -> HomeScreen(
                            onSearchClick = { navigator.switchTab(Screen.Search) },
                            onCategoryClick = { category -> navigator.push(Screen.ProductList(category.id, category.name)) },
                            onProductClick = { productId -> navigator.push(Screen.ProductDetail(productId)) },
                            onSeeAllCategories = { navigator.push(Screen.CategoryList) },
                            onSellerClick = { vendor -> vendor.slug?.let { navigator.push(Screen.Store(it, vendor.name)) } },
                        )

                        is Screen.Store -> StoreScreen(
                            slug = screen.slug,
                            title = screen.title,
                            onBack = { navigator.pop() },
                            onProductClick = { productId -> navigator.push(Screen.ProductDetail(productId)) },
                            openUrl = openUrl,
                        )

                        is Screen.Search -> SearchScreen(
                            onProductClick = { productId -> navigator.push(Screen.ProductDetail(productId)) },
                        )

                        is Screen.Orders -> OrdersListScreen(
                            onOrderClick = { orderId -> navigator.push(Screen.OrderDetail(orderId)) },
                            onNeedHelp = { orderId -> navigator.push(Screen.ContactUs(orderId)) },
                            onGoToCart = { navigator.push(Screen.Cart) },
                            onStartShopping = { navigator.switchTab(Screen.Home) },
                        )

                        is Screen.Account -> AccountScreen(
                            onMenuSelected = { code ->
                                when (val target = ACCOUNT_MENU_ROUTES[code]) {
                                    Screen.Orders -> navigator.switchTab(Screen.Orders)
                                    null -> Unit
                                    else -> navigator.push(target)
                                }
                            },
                            onStaticPageSelected = { topic -> navigator.push(Screen.HelpContent(topic)) },
                            onLoggedOut = { resetSessionScopedState(); navigator.replaceAll(Screen.Signin) },
                        )

                        is Screen.CategoryList -> CategoryListScreen(
                            onBack = { navigator.pop() },
                            onCategoryClick = { category -> navigator.push(Screen.ProductList(category.id, category.name)) },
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
                            onBrowseProducts = { navigator.switchTab(Screen.Home) },
                        )

                        is Screen.Checkout -> CheckoutScreen(
                            onBack = { navigator.pop() },
                            onOrderPlaced = { orderId -> navigator.replaceAll(Screen.OrderConfirmation(orderId)) },
                            onAddAddress = { navigator.push(Screen.AddEditAddress(null)) },
                        )

                        is Screen.OrderConfirmation -> OrderConfirmationScreen(
                            orderId = screen.orderId,
                            onViewOrder = { orderId -> navigator.replaceAll(Screen.OrderDetail(orderId)) },
                            onContinueShopping = { navigator.switchTab(Screen.Home) },
                        )

                        is Screen.OrderDetail -> OrderDetailScreen(
                            orderId = screen.orderId,
                            onBack = { navigator.pop() },
                            onNeedHelp = { navigator.push(Screen.ContactUs(screen.orderId)) },
                            onGoToCart = { navigator.push(Screen.Cart) },
                        )

                        is Screen.Profile -> ProfileScreen(onBack = { navigator.pop() })

                        is Screen.AddressList -> AddressListScreen(
                            onBack = { navigator.pop() },
                            onAddAddress = { navigator.push(Screen.AddEditAddress(null)) },
                            onEditAddress = { id -> navigator.push(Screen.AddEditAddress(id)) },
                        )

                        is Screen.AddEditAddress -> AddEditAddressScreen(
                            addressId = screen.addressId,
                            onBack = { navigator.pop() },
                            onSaved = { navigator.pop() },
                        )

                        is Screen.Wishlist -> WishlistScreen(
                            onBack = { navigator.pop() },
                            onProductClick = { productId -> navigator.push(Screen.ProductDetail(productId)) },
                        )

                        is Screen.Refer -> ReferScreen(
                            onBack = { navigator.pop() },
                            onShare = { text -> shareText(text) },
                        )

                        is Screen.Help -> HelpScreen(
                            onBack = { navigator.pop() },
                            onTopicClick = { topic ->
                                if (topic == "Contact us") navigator.push(Screen.ContactUs())
                                else navigator.push(Screen.HelpContent(topic))
                            },
                        )

                        is Screen.HelpContent -> HelpContentScreen(topic = screen.topic, onBack = { navigator.pop() })

                        is Screen.ContactUs -> ContactUsScreen(onBack = { navigator.pop() }, orderId = screen.orderId)
                    }
                }
            }
        }
    }
}
