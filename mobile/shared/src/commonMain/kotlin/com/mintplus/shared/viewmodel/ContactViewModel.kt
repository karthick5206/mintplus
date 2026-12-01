package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.media.PickedImage
import com.mintplus.shared.network.AccountApi
import com.mintplus.shared.network.ContactApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

const val MAX_CONTACT_IMAGES = 5

data class ContactUiState(
    val name: String = "",
    val email: String = "",
    val message: String = "",
    val images: List<PickedImage> = emptyList(),
    val isSubmitting: Boolean = false,
    val errorMessage: String? = null,
    val isSent: Boolean = false,
)

class ContactViewModel(
    private val contactApi: ContactApi,
    private val accountApi: AccountApi,
    orderId: String? = null,
) : ViewModel() {
    private val _uiState = MutableStateFlow(
        ContactUiState(message = orderId?.let { "Order #${it.take(8)}: " } ?: ""),
    )
    val uiState: StateFlow<ContactUiState> = _uiState.asStateFlow()

    init {
        // Pre-fill from the logged-in customer's profile -- Contact us is only reachable from My
        // Account, so there's always a signed-in customer to source this from.
        viewModelScope.launch {
            runCatching { accountApi.me() }
                .onSuccess { customer ->
                    _uiState.value = _uiState.value.copy(name = customer.name ?: "", email = customer.email)
                }
        }
    }

    fun setName(value: String) {
        _uiState.value = _uiState.value.copy(name = value)
    }

    fun setEmail(value: String) {
        _uiState.value = _uiState.value.copy(email = value)
    }

    fun setMessage(value: String) {
        _uiState.value = _uiState.value.copy(message = value)
    }

    fun addImages(picked: List<PickedImage>) {
        val state = _uiState.value
        _uiState.value = state.copy(images = (state.images + picked).take(MAX_CONTACT_IMAGES))
    }

    fun removeImage(index: Int) {
        _uiState.value = _uiState.value.copy(images = _uiState.value.images.filterIndexed { i, _ -> i != index })
    }

    fun submit() {
        val state = _uiState.value
        if (state.name.isBlank() || state.email.isBlank() || state.message.isBlank()) {
            _uiState.value = state.copy(errorMessage = "Please fill in your name, email, and message")
            return
        }
        _uiState.value = state.copy(isSubmitting = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { contactApi.submit(state.name, state.email, state.message, state.images) }
                .onSuccess { _uiState.value = _uiState.value.copy(isSubmitting = false, isSent = true, message = "", images = emptyList()) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isSubmitting = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun sendAnother() {
        _uiState.value = _uiState.value.copy(isSent = false)
    }
}
