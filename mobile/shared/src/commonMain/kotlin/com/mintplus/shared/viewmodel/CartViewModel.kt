package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.data.CartRepository
import com.mintplus.shared.domain.CartSummary
import com.mintplus.shared.network.dto.ProductDto
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class CartViewModel(private val cartRepository: CartRepository) : ViewModel() {
    val cartSummary: StateFlow<CartSummary> = cartRepository.cartSummary.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = CartSummary(emptyList()),
    )

    /** Quick add from a product card: one more of [product], creating the cart line if needed. */
    fun add(product: ProductDto) {
        viewModelScope.launch { cartRepository.addOrIncrement(product, 1) }
    }

    fun incrementQuantity(productId: String, currentQuantity: Int) {
        viewModelScope.launch { cartRepository.setQuantity(productId, currentQuantity + 1) }
    }

    fun decrementQuantity(productId: String, currentQuantity: Int) {
        viewModelScope.launch { cartRepository.setQuantity(productId, currentQuantity - 1) }
    }

    fun remove(productId: String) {
        viewModelScope.launch { cartRepository.remove(productId) }
    }
}
