package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.data.CartRepository
import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.domain.CartSummary
import com.mintplus.shared.network.AddressApi
import com.mintplus.shared.network.CouponsApi
import com.mintplus.shared.network.OrdersApi
import com.mintplus.shared.network.dto.AddressDto
import com.mintplus.shared.network.dto.CouponResultDto
import com.mintplus.shared.network.dto.CreateOrderRequest
import com.mintplus.shared.network.dto.OrderDto
import com.mintplus.shared.network.dto.OrderItemInputDto
import com.mintplus.shared.network.dto.UpdateOrderStatusRequest
import com.mintplus.shared.payment.PaymentLauncher
import com.mintplus.shared.payment.PaymentResult
import com.mintplus.shared.payment.PaymentSessionParams
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

enum class PaymentMode { COD, ONLINE }

data class CheckoutUiState(
    val cart: CartSummary = CartSummary(emptyList()),
    val addresses: List<AddressDto> = emptyList(),
    val selectedAddressId: String? = null,
    val paymentMode: PaymentMode = PaymentMode.COD,
    val couponCode: String = "",
    val appliedCoupon: CouponResultDto? = null,
    val isLoading: Boolean = false,
    val isPlacingOrder: Boolean = false,
    val errorMessage: String? = null,
    val placedOrder: OrderDto? = null,
) {
    val couponAmount: Double get() = appliedCoupon?.offerAmount ?: 0.0
    val grandTotal: Double get() = (cart.grandTotal - couponAmount).coerceAtLeast(0.0)
}

class CheckoutViewModel(
    private val cartRepository: CartRepository,
    private val addressApi: AddressApi,
    private val couponsApi: CouponsApi,
    private val ordersApi: OrdersApi,
    private val paymentLauncher: PaymentLauncher,
    private val sessionStore: SessionStore,
) : ViewModel() {
    private val _uiState = MutableStateFlow(CheckoutUiState())
    val uiState: StateFlow<CheckoutUiState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            cartRepository.cartSummary.collect { summary -> _uiState.value = _uiState.value.copy(cart = summary) }
        }
        loadAddresses()
    }

    fun loadAddresses() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            runCatching { addressApi.list() }
                .onSuccess { addresses ->
                    val defaultId = addresses.firstOrNull { it.isDefault }?.id ?: addresses.firstOrNull()?.id
                    _uiState.value = _uiState.value.copy(isLoading = false, addresses = addresses, selectedAddressId = defaultId)
                }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun selectAddress(id: String) {
        _uiState.value = _uiState.value.copy(selectedAddressId = id)
    }

    fun setPaymentMode(mode: PaymentMode) {
        _uiState.value = _uiState.value.copy(paymentMode = mode)
    }

    fun setCouponCode(code: String) {
        _uiState.value = _uiState.value.copy(couponCode = code)
    }

    fun applyCoupon() {
        val code = _uiState.value.couponCode.trim()
        if (code.isEmpty()) return
        viewModelScope.launch {
            runCatching { couponsApi.check(code, _uiState.value.cart.grandTotal) }
                .onSuccess { result -> _uiState.value = _uiState.value.copy(appliedCoupon = result, errorMessage = null) }
                .onFailure { error -> _uiState.value = _uiState.value.copy(errorMessage = error.friendlyMessage(), appliedCoupon = null) }
        }
    }

    fun placeOrder(onPlaced: (OrderDto) -> Unit) {
        val state = _uiState.value
        val addressId = state.selectedAddressId
        if (addressId == null || state.cart.items.isEmpty()) {
            _uiState.value = state.copy(errorMessage = "Add an address and at least one item before checking out")
            return
        }

        _uiState.value = state.copy(isPlacingOrder = true, errorMessage = null)
        viewModelScope.launch {
            runCatching {
                val order = ordersApi.create(
                    CreateOrderRequest(
                        items = state.cart.items.map { OrderItemInputDto(it.productId, it.quantity) },
                        addressId = addressId,
                        paymentMode = state.paymentMode.name,
                        couponCode = state.appliedCoupon?.code,
                    ),
                )

                val finalOrder = if (state.paymentMode == PaymentMode.ONLINE && order.payment != null) {
                    val result = paymentLauncher.launchCheckout(
                        PaymentSessionParams(
                            orderId = order.id,
                            cashfreeOrderId = order.payment.cashfreeOrderId,
                            cashfreeToken = order.payment.cashfreeToken,
                            orderAmount = order.orderAmount,
                            customerPhone = sessionStore.customerId.orEmpty(),
                            customerEmail = null,
                        ),
                    )
                    when (result) {
                        is PaymentResult.Success ->
                            ordersApi.updateStatus(order.id, UpdateOrderStatusRequest(paymentStatus = "SUCCESS", orderStatus = "CONFIRMED"))
                        is PaymentResult.Failed ->
                            ordersApi.updateStatus(order.id, UpdateOrderStatusRequest(paymentStatus = "FAILED"))
                        PaymentResult.Cancelled -> order
                    }
                } else {
                    order
                }

                cartRepository.clear()
                finalOrder
            }.onSuccess { order ->
                _uiState.value = _uiState.value.copy(isPlacingOrder = false, placedOrder = order)
                onPlaced(order)
            }.onFailure { error ->
                _uiState.value = _uiState.value.copy(isPlacingOrder = false, errorMessage = error.friendlyMessage())
            }
        }
    }
}
