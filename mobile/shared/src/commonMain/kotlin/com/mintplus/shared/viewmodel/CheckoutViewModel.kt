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
import com.mintplus.shared.network.dto.CouponSuggestionDto
import com.mintplus.shared.network.dto.CreateOrderRequest
import com.mintplus.shared.network.dto.OrderDto
import com.mintplus.shared.network.dto.OrderItemInputDto
import com.mintplus.shared.network.dto.OrderPreviewDto
import com.mintplus.shared.network.dto.PreviewOrderRequest
import com.mintplus.shared.network.dto.UpdateOrderStatusRequest
import com.mintplus.shared.network.dto.UpiPaymentDto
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
    val couponSuggestions: List<CouponSuggestionDto> = emptyList(),
    val preview: OrderPreviewDto? = null,
    val isLoading: Boolean = false,
    val isPlacingOrder: Boolean = false,
    val errorMessage: String? = null,
    val placedOrder: OrderDto? = null,
    // Set once the customer taps "Place order" with UPI selected -- shows the QR/link, but no
    // order has been created yet. Only confirming payment (placeOrder() called again while this
    // is set) actually creates the order; cancelUpiPayment() discards it with nothing left behind.
    val upiPayment: UpiPaymentDto? = null,
    val isStartingUpiPayment: Boolean = false,
) {
    val couponAmount: Double get() = preview?.coupon?.offerAmount ?: 0.0
    val grandTotal: Double get() = preview?.orderAmount ?: 0.0
    /** Sellers below their minimum order, per the server; the order can't be placed while set. */
    val minOrderShortfalls get() = preview?.minOrderShortfalls.orEmpty()
}

class CheckoutViewModel(
    private val cartRepository: CartRepository,
    private val addressApi: AddressApi,
    private val ordersApi: OrdersApi,
    private val couponsApi: CouponsApi,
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
                refreshCouponSuggestions()
            }
        }
        loadAddresses()
    }

    // Coupons this customer can actually use right now, best discount first -- shown so they
    // don't have to already know a code to get a discount.
    private fun refreshCouponSuggestions() {
        val state = _uiState.value
        if (state.cart.items.isEmpty() || state.appliedCouponCode != null) return
        viewModelScope.launch {
            runCatching { couponsApi.suggestions(state.cart.subtotal) }
                .onSuccess { result -> _uiState.value = _uiState.value.copy(couponSuggestions = result) }
                .onFailure { _uiState.value = _uiState.value.copy(couponSuggestions = emptyList()) }
        }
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
                        addressId = state.selectedAddressId,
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
                    // Delivery depends on the address (seller delivery rules), so re-price for it.
                    refreshPreview()
                }
                .onFailure { error -> _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = error.friendlyMessage()) }
        }
    }

    fun selectAddress(id: String) {
        if (_uiState.value.selectedAddressId == id) return
        _uiState.value = _uiState.value.copy(selectedAddressId = id)
        refreshPreview()
    }

    fun setPaymentMode(mode: PaymentMode) {
        // Switching modes after already fetching a UPI QR (but before confirming) discards it --
        // nothing was ever created for it.
        _uiState.value = _uiState.value.copy(paymentMode = mode, upiPayment = null)
    }

    fun cancelUpiPayment() {
        _uiState.value = _uiState.value.copy(upiPayment = null)
    }

    fun setCouponCode(code: String) {
        _uiState.value = _uiState.value.copy(couponCode = code)
    }

    fun applyCoupon(explicitCode: String? = null) {
        val code = (explicitCode ?: _uiState.value.couponCode).trim()
        if (code.isEmpty()) return
        val state = _uiState.value
        viewModelScope.launch {
            runCatching {
                ordersApi.preview(
                    PreviewOrderRequest(
                        items = state.cart.items.map { OrderItemInputDto(it.productId, it.quantity) },
                        couponCode = code,
                        addressId = state.selectedAddressId,
                    ),
                )
            }
                .onSuccess { result ->
                    _uiState.value = _uiState.value.copy(
                        couponCode = code,
                        appliedCouponCode = code,
                        preview = result,
                        errorMessage = null,
                        couponSuggestions = emptyList(),
                    )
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

        if (state.minOrderShortfalls.isNotEmpty()) {
            val s = state.minOrderShortfalls.first()
            _uiState.value = state.copy(errorMessage = "Minimum order from ${s.vendorName} is ₹${s.minOrderAmount.toInt()}. Please add more from this seller.")
            return
        }

        // First tap on UPI: show the QR/link, don't create anything yet. The order is only
        // created on the *next* tap of this same button, once upiPayment is already set below.
        if (state.paymentMode == PaymentMode.UPI && state.upiPayment == null) {
            startUpiPayment()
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

    private fun startUpiPayment() {
        val state = _uiState.value
        _uiState.value = state.copy(isStartingUpiPayment = true, errorMessage = null)
        viewModelScope.launch {
            runCatching {
                ordersApi.previewUpi(
                    PreviewOrderRequest(
                        items = state.cart.items.map { OrderItemInputDto(it.productId, it.quantity) },
                        couponCode = state.appliedCouponCode,
                        addressId = state.selectedAddressId,
                    ),
                )
            }
                .onSuccess { result ->
                    _uiState.value = _uiState.value.copy(isStartingUpiPayment = false, upiPayment = result.upiPayment)
                }
                .onFailure { error ->
                    _uiState.value = _uiState.value.copy(isStartingUpiPayment = false, errorMessage = error.friendlyMessage())
                }
        }
    }
}
