package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.data.AuthRepository
import com.mintplus.shared.network.ApiException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class AuthStep { ENTER_DETAILS, ENTER_OTP, VERIFIED, ENTER_NEW_PASSWORD }

data class AuthUiState(
    val step: AuthStep = AuthStep.ENTER_DETAILS,
    val mobile: String = "",
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val devOtpHint: String? = null,
)

class AuthViewModel(private val authRepository: AuthRepository) : ViewModel() {
    private val _uiState = MutableStateFlow(AuthUiState())
    val uiState: StateFlow<AuthUiState> = _uiState.asStateFlow()

    fun startSignup(mobile: String, name: String, email: String?, password: String?, referralCode: String?) {
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        viewModelScope.launch {
            runCatching { authRepository.signup(mobile, name, email, password, referralCode) }
                .onSuccess { response ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            step = AuthStep.ENTER_OTP,
                            mobile = response.mobile,
                            devOtpHint = response.devOtp,
                        )
                    }
                }
                .onFailure { error -> _uiState.update { it.copy(isLoading = false, errorMessage = error.friendlyMessage()) } }
        }
    }

    fun startLoginOtp(mobile: String) {
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        viewModelScope.launch {
            runCatching { authRepository.requestOtp(mobile, "LOGIN") }
                .onSuccess { response ->
                    _uiState.update {
                        it.copy(isLoading = false, step = AuthStep.ENTER_OTP, mobile = mobile, devOtpHint = response.devOtp)
                    }
                }
                .onFailure { error -> _uiState.update { it.copy(isLoading = false, errorMessage = error.friendlyMessage()) } }
        }
    }

    fun verifyOtp(code: String, purpose: String, onVerified: () -> Unit) {
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        viewModelScope.launch {
            runCatching { authRepository.verifyOtp(_uiState.value.mobile, code, purpose) }
                .onSuccess {
                    _uiState.update { it.copy(isLoading = false, step = AuthStep.VERIFIED) }
                    onVerified()
                }
                .onFailure { error -> _uiState.update { it.copy(isLoading = false, errorMessage = error.friendlyMessage()) } }
        }
    }

    fun startForgotPassword(mobile: String) {
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        viewModelScope.launch {
            runCatching { authRepository.requestOtp(mobile, "RESET_PASSWORD") }
                .onSuccess { response ->
                    _uiState.update {
                        it.copy(isLoading = false, step = AuthStep.ENTER_OTP, mobile = mobile, devOtpHint = response.devOtp)
                    }
                }
                .onFailure { error -> _uiState.update { it.copy(isLoading = false, errorMessage = error.friendlyMessage()) } }
        }
    }

    fun resetPassword(code: String, newPassword: String, onDone: () -> Unit) {
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        viewModelScope.launch {
            runCatching { authRepository.resetPassword(_uiState.value.mobile, code, newPassword) }
                .onSuccess {
                    _uiState.update { it.copy(isLoading = false, step = AuthStep.VERIFIED) }
                    onDone()
                }
                .onFailure { error -> _uiState.update { it.copy(isLoading = false, errorMessage = error.friendlyMessage()) } }
        }
    }

    fun clearError() {
        _uiState.update { it.copy(errorMessage = null) }
    }
}

fun Throwable.friendlyMessage(): String = when (this) {
    is ApiException -> message ?: "Something went wrong"
    else -> message ?: "Something went wrong. Please check your connection."
}
