package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.CatalogApi
import com.mintplus.shared.network.dto.CategoryDto
import com.mintplus.shared.network.dto.ProductDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class HomeUiState(
    val categories: List<CategoryDto> = emptyList(),
    val topSelling: List<ProductDto> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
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
                val categories = catalogApi.listCategories()
                val topSelling = catalogApi.listProducts(topSelling = true, limit = 20)
                categories to topSelling.items
            }.onSuccess { (categories, topSelling) ->
                _uiState.value = _uiState.value.copy(isLoading = false, categories = categories, topSelling = topSelling)
            }.onFailure { error ->
                _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage())
            }
        }
    }
}
