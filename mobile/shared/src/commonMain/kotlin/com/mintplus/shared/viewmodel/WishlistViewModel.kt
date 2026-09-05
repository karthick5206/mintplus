package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.WishlistApi
import com.mintplus.shared.network.dto.ProductDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class WishlistUiState(
    val products: List<ProductDto> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
)

class WishlistViewModel(private val wishlistApi: WishlistApi) : ViewModel() {
    private val _uiState = MutableStateFlow(WishlistUiState())
    val uiState: StateFlow<WishlistUiState> = _uiState.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { wishlistApi.list() }
                .onSuccess { products -> _uiState.value = _uiState.value.copy(isLoading = false, products = products) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun remove(productId: String) {
        viewModelScope.launch {
            runCatching { wishlistApi.remove(productId) }.onSuccess { refresh() }
        }
    }
}
