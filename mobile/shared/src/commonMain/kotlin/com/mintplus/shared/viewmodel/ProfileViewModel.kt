package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.AccountApi
import com.mintplus.shared.network.dto.CustomerDto
import com.mintplus.shared.network.dto.UpdateProfileRequest
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ProfileUiState(
    val customer: CustomerDto? = null,
    val isLoading: Boolean = false,
    val isSaving: Boolean = false,
    val errorMessage: String? = null,
    val saved: Boolean = false,
)

class ProfileViewModel(private val accountApi: AccountApi) : ViewModel() {
    private val _uiState = MutableStateFlow(ProfileUiState())
    val uiState: StateFlow<ProfileUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun load() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { accountApi.me() }
                .onSuccess { customer -> _uiState.value = _uiState.value.copy(isLoading = false, customer = customer) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun save(name: String, email: String?) {
        _uiState.value = _uiState.value.copy(isSaving = true, errorMessage = null, saved = false)
        viewModelScope.launch {
            runCatching { accountApi.updateProfile(UpdateProfileRequest(name = name, email = email)) }
                .onSuccess { customer -> _uiState.value = _uiState.value.copy(isSaving = false, customer = customer, saved = true) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isSaving = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun consumeSavedEvent() {
        _uiState.value = _uiState.value.copy(saved = false)
    }
}
