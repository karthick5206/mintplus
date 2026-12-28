package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.CatalogApi
import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.shared.network.dto.VendorDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/** One titled group of a seller's products, in the order their categories first appear. */
data class StoreSection(val title: String, val products: List<ProductDto>)

data class StoreUiState(
    val vendor: VendorDto? = null,
    val sections: List<StoreSection> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
)

class StoreViewModel(
    private val catalogApi: CatalogApi,
    private val slug: String,
) : ViewModel() {
    private val _uiState = MutableStateFlow(StoreUiState())
    val uiState: StateFlow<StoreUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun load() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching {
                val vendor = catalogApi.getVendor(slug)
                val products = catalogApi.listProducts(vendorId = vendor.id, limit = 100).items
                    .filter { it.vendorId == vendor.id }
                val categoryNames = runCatching { catalogApi.listCategories() }.getOrDefault(emptyList())
                    .associate { it.id to it.name }
                val sections = products
                    .groupBy { it.categoryId }
                    .map { (categoryId, items) -> StoreSection(categoryNames[categoryId] ?: "Products", items) }
                vendor to sections
            }.onSuccess { (vendor, sections) ->
                _uiState.value = _uiState.value.copy(isLoading = false, vendor = vendor, sections = sections)
            }.onFailure { error ->
                _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage())
            }
        }
    }
}
