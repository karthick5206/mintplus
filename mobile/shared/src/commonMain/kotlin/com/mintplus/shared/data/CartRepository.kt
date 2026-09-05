package com.mintplus.shared.data

import app.cash.sqldelight.coroutines.asFlow
import app.cash.sqldelight.coroutines.mapToList
import com.mintplus.shared.cache.MintDatabase
import com.mintplus.shared.domain.CartLineItem
import com.mintplus.shared.domain.CartSummary
import com.mintplus.shared.network.dto.ProductDto
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class CartRepository(
    database: MintDatabase,
    private val dispatcher: CoroutineDispatcher = Dispatchers.Default,
) {
    private val queries = database.cartQueries

    val cartSummary: Flow<CartSummary> =
        queries.selectAll()
            .asFlow()
            .mapToList(dispatcher)
            .map { rows -> CartSummary(rows.map { it.toDomain() }) }

    suspend fun addOrIncrement(product: ProductDto, quantity: Int = 1) {
        val existing = queries.selectByProductId(product.id).executeAsOneOrNull()
        val newQuantity = (existing?.quantity?.toInt() ?: 0) + quantity
        queries.upsertItem(
            productId = product.id,
            productName = product.name,
            productLogo = product.logoUrl,
            price = product.price,
            mrp = product.mrp,
            quantity = newQuantity.toLong(),
            cgst = product.cgst,
            sgst = product.sgst,
            igst = product.igst,
            deliveryCost = product.deliveryCost,
            units = product.units,
        )
    }

    suspend fun setQuantity(productId: String, quantity: Int) {
        if (quantity <= 0) {
            queries.deleteItem(productId)
        } else {
            queries.updateQuantity(quantity.toLong(), productId)
        }
    }

    suspend fun remove(productId: String) {
        queries.deleteItem(productId)
    }

    suspend fun clear() {
        queries.clearCart()
    }
}

private fun com.mintplus.shared.cache.CartItem.toDomain() = CartLineItem(
    productId = productId,
    productName = productName,
    productLogo = productLogo,
    price = price,
    mrp = mrp,
    quantity = quantity.toInt(),
    cgst = cgst,
    sgst = sgst,
    igst = igst,
    deliveryCost = deliveryCost,
    units = units,
)
