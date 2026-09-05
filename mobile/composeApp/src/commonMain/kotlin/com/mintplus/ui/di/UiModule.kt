package com.mintplus.ui.di

import com.mintplus.shared.viewmodel.AuthViewModel
import com.mintplus.shared.viewmodel.CartViewModel
import com.mintplus.shared.viewmodel.CheckoutViewModel
import com.mintplus.shared.viewmodel.HomeViewModel
import com.mintplus.shared.viewmodel.ProductDetailViewModel
import com.mintplus.shared.viewmodel.ProductListViewModel
import org.koin.dsl.module

val uiModule = module {
    factory { AuthViewModel(get()) }
    factory { HomeViewModel(get()) }
    factory { (categoryId: String?) -> ProductListViewModel(get(), categoryId) }
    factory { (productId: String) -> ProductDetailViewModel(get(), get(), productId) }
    factory { CartViewModel(get()) }
    factory { CheckoutViewModel(get(), get(), get(), get(), get(), get()) }
}
