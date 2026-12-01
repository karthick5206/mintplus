package com.mintplus.shared.network

import com.mintplus.shared.network.dto.CreateOrderRequest
import com.mintplus.shared.network.dto.InvoiceLinkDto
import com.mintplus.shared.network.dto.OrderDto
import com.mintplus.shared.network.dto.OrderPreviewDto
import com.mintplus.shared.network.dto.PreviewOrderRequest
import com.mintplus.shared.network.dto.ReorderResponseDto
import com.mintplus.shared.network.dto.UpdateOrderStatusRequest
import com.mintplus.shared.network.dto.UpiPaymentDto
import com.mintplus.shared.network.dto.UpiPreviewDto
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.setBody

class OrdersApi(private val client: HttpClient) {
    suspend fun create(request: CreateOrderRequest): OrderDto =
        client.post("orders") { setBody(request) }.bodyOrThrow()

    suspend fun preview(request: PreviewOrderRequest): OrderPreviewDto =
        client.post("orders/preview") { setBody(request) }.bodyOrThrow()

    suspend fun previewUpi(request: PreviewOrderRequest): UpiPreviewDto =
        client.post("orders/upi-preview") { setBody(request) }.bodyOrThrow()

    suspend fun list(): List<OrderDto> = client.get("orders").bodyOrThrow()

    suspend fun getOne(id: String): OrderDto = client.get("orders/$id").bodyOrThrow()

    suspend fun updateStatus(id: String, request: UpdateOrderStatusRequest): OrderDto =
        client.patch("orders/$id/status") { setBody(request) }.bodyOrThrow()

    suspend fun getInvoiceLink(id: String): InvoiceLinkDto = client.get("orders/$id/invoice-link").bodyOrThrow()

    suspend fun getUpiPayment(id: String): UpiPaymentDto = client.get("orders/$id/upi-payment").bodyOrThrow()

    suspend fun reorder(id: String): ReorderResponseDto = client.get("orders/$id/reorder").bodyOrThrow()
}
