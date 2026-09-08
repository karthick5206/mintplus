package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.network.OrdersApi
import com.mintplus.shared.network.dto.OrderDto
import com.mintplus.shared.network.dto.UpiPaymentDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class OrdersListUiState(
    val orders: List<OrderDto> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
)

class OrdersListViewModel(private val ordersApi: OrdersApi) : ViewModel() {
    private val _uiState = MutableStateFlow(OrdersListUiState())
    val uiState: StateFlow<OrdersListUiState> = _uiState.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { ordersApi.list() }
                .onSuccess { orders -> _uiState.value = _uiState.value.copy(isLoading = false, orders = orders) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }
}

data class OrderDetailUiState(
    val order: OrderDto? = null,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val isLoadingInvoice: Boolean = false,
    val invoiceUrl: String? = null,
    val upiPayment: UpiPaymentDto? = null,
)

class OrderDetailViewModel(private val ordersApi: OrdersApi, private val orderId: String) : ViewModel() {
    private val _uiState = MutableStateFlow(OrderDetailUiState())
    val uiState: StateFlow<OrderDetailUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun load() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { ordersApi.getOne(orderId) }
                .onSuccess { order ->
                    _uiState.value = _uiState.value.copy(isLoading = false, order = order)
                    if (order.paymentMode == "UPI") loadUpiPayment()
                }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }

    // Re-derivable at any time from the order's id and amount (no payment gateway involved), so
    // it's fetched on demand rather than persisted -- safe to call again after a process death.
    fun loadUpiPayment() {
        viewModelScope.launch {
            runCatching { ordersApi.getUpiPayment(orderId) }
                .onSuccess { upiPayment -> _uiState.value = _uiState.value.copy(upiPayment = upiPayment) }
                .onFailure { /* checkout can still show the order without the QR; not fatal */ }
        }
    }

    fun viewInvoice(onLinkReady: (String) -> Unit) {
        _uiState.value = _uiState.value.copy(isLoadingInvoice = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { ordersApi.getInvoiceLink(orderId) }
                .onSuccess { link ->
                    _uiState.value = _uiState.value.copy(isLoadingInvoice = false, invoiceUrl = link.url)
                    onLinkReady(link.url)
                }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoadingInvoice = false, errorMessage = error.friendlyMessage()) }
        }
    }
}
