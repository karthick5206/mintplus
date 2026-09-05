package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.CatalogApi
import com.mintplus.shared.network.dto.ProductDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ProductListUiState(
    val products: List<ProductDto> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
)

class ProductListViewModel(
    private val catalogApi: CatalogApi,
    private val categoryId: String? = null,
) : ViewModel() {
    private val _uiState = MutableStateFlow(ProductListUiState())
    val uiState: StateFlow<ProductListUiState> = _uiState.asStateFlow()

    init {
        load(null)
    }

    fun load(search: String?) {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { catalogApi.listProducts(categoryId = categoryId, search = search, limit = 50) }
                .onSuccess { page -> _uiState.value = _uiState.value.copy(isLoading = false, products = page.items) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }
}
