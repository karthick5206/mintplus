package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.data.CartRepository
import com.mintplus.shared.network.CatalogApi
import com.mintplus.shared.network.dto.ProductDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ProductDetailUiState(
    val product: ProductDto? = null,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val addedToCart: Boolean = false,
)

class ProductDetailViewModel(
    private val catalogApi: CatalogApi,
    private val cartRepository: CartRepository,
    private val productId: String,
) : ViewModel() {
    private val _uiState = MutableStateFlow(ProductDetailUiState())
    val uiState: StateFlow<ProductDetailUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun load() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { catalogApi.getProduct(productId) }
                .onSuccess { product -> _uiState.value = _uiState.value.copy(isLoading = false, product = product) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun addToCart(quantity: Int) {
        val product = _uiState.value.product ?: return
        viewModelScope.launch {
            cartRepository.addOrIncrement(product, quantity)
            _uiState.value = _uiState.value.copy(addedToCart = true)
        }
    }

    fun consumeAddedToCartEvent() {
        _uiState.value = _uiState.value.copy(addedToCart = false)
    }
}
