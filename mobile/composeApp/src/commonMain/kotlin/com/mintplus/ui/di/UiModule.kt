package com.mintplus.ui.di

import com.mintplus.shared.viewmodel.AccountViewModel
import com.mintplus.shared.viewmodel.AddEditAddressViewModel
import com.mintplus.shared.viewmodel.AddressListViewModel
import com.mintplus.shared.viewmodel.AuthViewModel
import com.mintplus.shared.viewmodel.CartViewModel
import com.mintplus.shared.viewmodel.CategoryListViewModel
import com.mintplus.shared.viewmodel.CheckoutViewModel
import com.mintplus.shared.viewmodel.ContactViewModel
import com.mintplus.shared.viewmodel.HomeViewModel
import com.mintplus.shared.viewmodel.OrderDetailViewModel
import com.mintplus.shared.viewmodel.OrdersListViewModel
import com.mintplus.shared.viewmodel.ProductDetailViewModel
import com.mintplus.shared.viewmodel.ProductListViewModel
import com.mintplus.shared.viewmodel.ProfileViewModel
import com.mintplus.shared.viewmodel.WishlistViewModel
import com.mintplus.shared.viewmodel.StoreViewModel
import org.koin.dsl.module

val uiModule = module {
    factory { AuthViewModel(get()) }
    factory { HomeViewModel(get()) }
    factory { (categoryId: String?) -> ProductListViewModel(get(), categoryId) }
    factory { (productId: String) -> ProductDetailViewModel(get(), get(), get(), get(), productId) }
    factory { CartViewModel(get()) }
    factory { CheckoutViewModel(get(), get(), get(), get(), get(), get()) }
    factory { AccountViewModel(get(), get()) }
    factory { ProfileViewModel(get()) }
    factory { AddressListViewModel(get()) }
    factory { AddEditAddressViewModel(get()) }
    factory { WishlistViewModel(get()) }
    factory { CategoryListViewModel(get()) }
    factory { (slug: String) -> StoreViewModel(get(), slug) }
    factory { OrdersListViewModel(get(), get()) }
    factory { (orderId: String) -> OrderDetailViewModel(get(), get(), orderId) }
    factory { (orderId: String?) -> ContactViewModel(get(), get(), orderId) }
}
