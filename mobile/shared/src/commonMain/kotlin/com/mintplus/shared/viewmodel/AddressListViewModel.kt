package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.AddressApi
import com.mintplus.shared.network.dto.AddressDto
import com.mintplus.shared.network.dto.UpsertAddressRequest
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class AddressListUiState(
    val addresses: List<AddressDto> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
)

class AddressListViewModel(private val addressApi: AddressApi) : ViewModel() {
    private val _uiState = MutableStateFlow(AddressListUiState())
    val uiState: StateFlow<AddressListUiState> = _uiState.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { addressApi.list() }
                .onSuccess { addresses -> _uiState.value = _uiState.value.copy(isLoading = false, addresses = addresses) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun delete(id: String) {
        viewModelScope.launch {
            runCatching { addressApi.delete(id) }.onSuccess { refresh() }
        }
    }
}

data class AddEditAddressUiState(
    val isSaving: Boolean = false,
    val errorMessage: String? = null,
    val saved: Boolean = false,
)

class AddEditAddressViewModel(private val addressApi: AddressApi) : ViewModel() {
    private val _uiState = MutableStateFlow(AddEditAddressUiState())
    val uiState: StateFlow<AddEditAddressUiState> = _uiState.asStateFlow()

    fun save(request: UpsertAddressRequest, existingId: String?) {
        _uiState.value = _uiState.value.copy(isSaving = true, errorMessage = null)
        viewModelScope.launch {
            runCatching {
                if (existingId != null) addressApi.update(existingId, request) else addressApi.create(request)
            }.onSuccess {
                _uiState.value = _uiState.value.copy(isSaving = false, saved = true)
            }.onFailure { error ->
                _uiState.value = _uiState.value.copy(isSaving = false, errorMessage = error.friendlyMessage())
            }
        }
    }
}
