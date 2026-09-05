package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.data.AuthRepository
import com.mintplus.shared.network.AccountApi
import com.mintplus.shared.network.dto.AccountMenuDto
import com.mintplus.shared.network.dto.CustomerDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class AccountUiState(
    val menus: List<AccountMenuDto> = emptyList(),
    val customer: CustomerDto? = null,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val loggedOut: Boolean = false,
    val isDeletingAccount: Boolean = false,
)

class AccountViewModel(
    private val accountApi: AccountApi,
    private val authRepository: AuthRepository,
) : ViewModel() {
    private val _uiState = MutableStateFlow(AccountUiState())
    val uiState: StateFlow<AccountUiState> = _uiState.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching {
                val menus = accountApi.listMenus()
                val me = accountApi.me()
                menus to me
            }.onSuccess { (menus, me) ->
                _uiState.value = _uiState.value.copy(isLoading = false, menus = menus, customer = me)
            }.onFailure { error ->
                _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage())
            }
        }
    }

    fun logout() {
        viewModelScope.launch {
            authRepository.logout()
            _uiState.value = _uiState.value.copy(loggedOut = true)
        }
    }

    fun deleteAccount() {
        _uiState.value = _uiState.value.copy(isDeletingAccount = true, errorMessage = null)
        viewModelScope.launch {
            runCatching {
                accountApi.deleteAccount()
                authRepository.logout()
            }.onSuccess {
                _uiState.value = _uiState.value.copy(isDeletingAccount = false, loggedOut = true)
            }.onFailure { error ->
                _uiState.value = _uiState.value.copy(isDeletingAccount = false, errorMessage = error.friendlyMessage())
            }
        }
    }
}
