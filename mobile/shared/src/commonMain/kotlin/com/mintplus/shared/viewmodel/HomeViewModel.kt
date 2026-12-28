package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.CatalogApi
import com.mintplus.shared.network.dto.BannerDto
import com.mintplus.shared.network.dto.CategoryDto
import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.shared.network.dto.VendorDto
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class HomeUiState(
    val banners: List<BannerDto> = emptyList(),
    val categories: List<CategoryDto> = emptyList(),
    val vendors: List<VendorDto> = emptyList(),
    val topSelling: List<ProductDto> = emptyList(),
    val newArrivals: List<ProductDto> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
)

private data class HomeData(
    val banners: List<BannerDto>,
    val categories: List<CategoryDto>,
    val vendors: List<VendorDto>,
    val topSelling: List<ProductDto>,
    val newArrivals: List<ProductDto>,
)

class HomeViewModel(private val catalogApi: CatalogApi) : ViewModel() {
    private val _uiState = MutableStateFlow(HomeUiState())
    val uiState: StateFlow<HomeUiState> = _uiState.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching {
                coroutineScope {
                    // Banners, sellers and the newest-products rail are optional extras: if any of
                    // them fails (e.g. a server without the sellers endpoint yet) home still loads.
                    val banners = async { runCatching { catalogApi.listBanners() }.getOrDefault(emptyList()) }
                    val vendors = async {
                        runCatching { catalogApi.listVendors() }.getOrDefault(emptyList())
                            .filter { !it.slug.isNullOrBlank() && it.productCount > 0 }
                    }
                    val latest = async { runCatching { catalogApi.listProducts(limit = 20).items }.getOrDefault(emptyList()) }
                    val categories = async { catalogApi.listCategories() }
                    val topSelling = async { catalogApi.listProducts(topSelling = true, limit = 20).items }
                    val top = topSelling.await()
                    val topIds = top.map { it.id }.toSet()
                    HomeData(
                        banners = banners.await(),
                        categories = categories.await().filter { it.productCount > 0 },
                        vendors = vendors.await(),
                        topSelling = top,
                        newArrivals = latest.await().filter { it.id !in topIds }.take(10),
                    )
                }
            }.onSuccess { data ->
                _uiState.value = _uiState.value.copy(
                    isLoading = false,
                    banners = data.banners,
                    categories = data.categories,
                    vendors = data.vendors,
                    topSelling = data.topSelling,
                    newArrivals = data.newArrivals,
                )
            }.onFailure { error ->
                _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage())
            }
        }
    }
}
