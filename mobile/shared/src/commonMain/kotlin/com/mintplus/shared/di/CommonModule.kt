package com.mintplus.shared.di

import com.mintplus.shared.cache.DatabaseDriverFactory
import com.mintplus.shared.cache.MintDatabase
import com.mintplus.shared.data.AuthRepository
import com.mintplus.shared.data.CartRepository
import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.data.ShopConfigRepository
import com.mintplus.shared.network.AccountApi
import com.mintplus.shared.network.AddressApi
import com.mintplus.shared.network.AuthApi
import com.mintplus.shared.network.CatalogApi
import com.mintplus.shared.network.ContactApi
import com.mintplus.shared.network.CouponsApi
import com.mintplus.shared.network.OrdersApi
import com.mintplus.shared.network.PushApi
import com.mintplus.shared.network.ReviewsApi
import com.mintplus.shared.network.SettingsApi
import com.mintplus.shared.network.WishlistApi
import com.mintplus.shared.network.createMintHttpClient
import com.mintplus.shared.payment.PaymentLauncher
import com.mintplus.shared.push.PushTokenProvider
import org.koin.dsl.module

/** Data-layer bindings only (network, cache, repositories). UI-layer ViewModel bindings live in
 * composeApp's own Koin module, since Koin's viewModel {} DSL requires Compose Runtime, which
 * this platform-agnostic module intentionally does not depend on. */
val commonModule = module {
    single { SessionStore(get()) }
    single { createMintHttpClient(get()) }

    single { AuthApi(get()) }
    single { CatalogApi(get()) }
    single { AddressApi(get()) }
    single { CouponsApi(get()) }
    single { OrdersApi(get()) }
    single { SettingsApi(get()) }
    single { AccountApi(get()) }
    single { WishlistApi(get()) }
    single { ContactApi(get()) }
    single { ReviewsApi(get()) }
    single { PushApi(get()) }
    single { PushTokenProvider() }

    single { MintDatabase(get<DatabaseDriverFactory>().createDriver()) }
    single { CartRepository(get()) }
    single { ShopConfigRepository(get()) }
    single { AuthRepository(get(), get(), get(), get(), get(), get()) }
    single { PaymentLauncher() }
}
