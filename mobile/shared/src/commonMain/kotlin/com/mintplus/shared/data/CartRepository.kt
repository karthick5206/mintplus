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
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map

class CartRepository(
    database: MintDatabase,
    private val dispatcher: CoroutineDispatcher = Dispatchers.Default,
) {
    private val queries = database.cartQueries

    /** Seller and minimum order per product, kept in memory: the cart table has no columns for
     * them and has no migrations. Items restored after an app restart lack it until re-added, and
     * the server still enforces the minimum at checkout. */
    private val sellerByProduct = MutableStateFlow<Map<String, SellerMin>>(emptyMap())

    private data class SellerMin(val vendorId: String, val vendorName: String?, val minOrderAmount: Double?)

    val cartSummary: Flow<CartSummary> =
        queries.selectAll()
            .asFlow()
            .mapToList(dispatcher)
            .map { rows -> rows.map { it.toDomain() } }
            .combine(sellerByProduct) { items, sellers ->
                CartSummary(
                    items.map { item ->
                        val s = sellers[item.productId] ?: return@map item
                        item.copy(vendorId = s.vendorId, vendorName = s.vendorName, minOrderAmount = s.minOrderAmount)
                    },
                )
            }

    /** Updates the remembered seller details from fresh product data (e.g. a product list load). */
    fun rememberSellers(products: List<ProductDto>) {
        if (products.isEmpty()) return
        sellerByProduct.value = sellerByProduct.value + products.associate {
            it.id to SellerMin(it.vendorId, it.vendorName, it.minOrderAmount)
        }
    }

    suspend fun addOrIncrement(product: ProductDto, quantity: Int = 1) {
        rememberSellers(listOf(product))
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
            // A seller with a delivery rule charges per order, worked out at checkout from the
            // address; the cart table has no column for that, so it is marked with -1 here.
            deliveryCost = if (product.deliveryNote != null) CartLineItem.DELIVERY_AT_CHECKOUT else product.deliveryCost,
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
