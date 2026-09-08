package com.mintplus.shared.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mintplus.shared.data.CartRepository
import com.mintplus.shared.data.SessionStore
import com.mintplus.shared.domain.CartSummary
import com.mintplus.shared.network.AddressApi
import com.mintplus.shared.network.OrdersApi
import com.mintplus.shared.network.dto.AddressDto
import com.mintplus.shared.network.dto.CreateOrderRequest
import com.mintplus.shared.network.dto.OrderDto
import com.mintplus.shared.network.dto.OrderItemInputDto
import com.mintplus.shared.network.dto.OrderPreviewDto
import com.mintplus.shared.network.dto.PreviewOrderRequest
import com.mintplus.shared.network.dto.UpdateOrderStatusRequest
import com.mintplus.shared.payment.PaymentLauncher
import com.mintplus.shared.payment.PaymentResult
import com.mintplus.shared.payment.PaymentSessionParams
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

enum class PaymentMode { COD, ONLINE, UPI }

data class CheckoutUiState(
    val cart: CartSummary = CartSummary(emptyList()),
    val addresses: List<AddressDto> = emptyList(),
    val selectedAddressId: String? = null,
    val paymentMode: PaymentMode = PaymentMode.COD,
    val couponCode: String = "",
    val appliedCouponCode: String? = null,
    val preview: OrderPreviewDto? = null,
    val isLoading: Boolean = false,
    val isPlacingOrder: Boolean = false,
    val errorMessage: String? = null,
    val placedOrder: OrderDto? = null,
) {
    val couponAmount: Double get() = preview?.coupon?.offerAmount ?: 0.0
    val grandTotal: Double get() = preview?.orderAmount ?: 0.0
}

class CheckoutViewModel(
    private val cartRepository: CartRepository,
    private val addressApi: AddressApi,
    private val ordersApi: OrdersApi,
    private val paymentLauncher: PaymentLauncher,
    private val sessionStore: SessionStore,
) : ViewModel() {
    private val _uiState = MutableStateFlow(CheckoutUiState())
    val uiState: StateFlow<CheckoutUiState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            cartRepository.cartSummary.collect { summary ->
                _uiState.value = _uiState.value.copy(cart = summary)
                refreshPreview()
            }
        }
        loadAddresses()
    }

    // Mirrors create()'s totals math server-side (discount applied to taxable value, GST
    // recalculated on the reduced base) so the summary shown here always matches what's charged.
    private fun refreshPreview() {
        val state = _uiState.value
        if (state.cart.items.isEmpty()) {
            _uiState.value = _uiState.value.copy(preview = null)
            return
        }
        viewModelScope.launch {
            runCatching {
                ordersApi.preview(
                    PreviewOrderRequest(
                        items = state.cart.items.map { OrderItemInputDto(it.productId, it.quantity) },
                        couponCode = state.appliedCouponCode,
                    ),
                )
            }
                .onSuccess { result -> _uiState.value = _uiState.value.copy(preview = result) }
                .onFailure { _uiState.value = _uiState.value.copy(preview = null) }
        }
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
        val state = _uiState.value
        viewModelScope.launch {
            runCatching {
                ordersApi.preview(
                    PreviewOrderRequest(
                        items = state.cart.items.map { OrderItemInputDto(it.productId, it.quantity) },
                        couponCode = code,
                    ),
                )
            }
                .onSuccess { result ->
                    _uiState.value = _uiState.value.copy(appliedCouponCode = code, preview = result, errorMessage = null)
                }
                .onFailure { error -> _uiState.value = _uiState.value.copy(errorMessage = error.friendlyMessage()) }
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
                        couponCode = state.appliedCouponCode,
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
