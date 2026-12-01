package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.data.CartRepository
import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.network.CatalogApi
import com.mintplus.shared.network.ReviewsApi
import com.mintplus.shared.network.dto.MyReviewDto
import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.shared.network.dto.ReviewListDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ProductDetailUiState(
    val product: ProductDto? = null,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val addedToCart: Boolean = false,
    val isSignedIn: Boolean = false,
    val reviews: ReviewListDto? = null,
    val myReview: MyReviewDto? = null,
    val isSubmittingReview: Boolean = false,
    val reviewError: String? = null,
)

class ProductDetailViewModel(
    private val catalogApi: CatalogApi,
    private val cartRepository: CartRepository,
    private val reviewsApi: ReviewsApi,
    private val sessionStore: SessionStore,
    private val productId: String,
) : ViewModel() {
    private val _uiState = MutableStateFlow(ProductDetailUiState())
    val uiState: StateFlow<ProductDetailUiState> = _uiState.asStateFlow()

    init {
        load()
        loadReviews()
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

    private fun loadReviews() {
        val signedIn = sessionStore.isLoggedIn
        _uiState.value = _uiState.value.copy(isSignedIn = signedIn)
        viewModelScope.launch {
            runCatching { reviewsApi.listForProduct(productId) }
                .onSuccess { reviews -> _uiState.value = _uiState.value.copy(reviews = reviews) }
            if (signedIn) {
                runCatching { reviewsApi.getMine(productId) }
                    .onSuccess { mine -> _uiState.value = _uiState.value.copy(myReview = mine) }
            }
        }
    }

    fun submitReview(rating: Int, comment: String?) {
        _uiState.value = _uiState.value.copy(isSubmittingReview = true, reviewError = null)
        viewModelScope.launch {
            runCatching { reviewsApi.upsert(productId, rating, comment?.ifBlank { null }) }
                .onSuccess {
                    _uiState.value = _uiState.value.copy(isSubmittingReview = false)
                    loadReviews()
                }
                .onFailure { error ->
                    _uiState.value = _uiState.value.copy(isSubmittingReview = false, reviewError = error.friendlyMessage())
                }
        }
    }

    fun deleteReview() {
        viewModelScope.launch {
            runCatching { reviewsApi.delete(productId) }
                .onSuccess { loadReviews() }
        }
    }

    fun consumeReviewError() {
        _uiState.value = _uiState.value.copy(reviewError = null)
    }
}
