package com.mintplus.shared.network

import com.mintplus.shared.network.dto.BannerDto
import com.mintplus.shared.network.dto.CategoryDto
import com.mintplus.shared.network.dto.ProductDto
import com.mintplus.shared.network.dto.ProductPageDto
import com.mintplus.shared.network.dto.VendorDto
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.parameter

class CatalogApi(private val client: HttpClient) {
    suspend fun listCategories(): List<CategoryDto> = client.get("catalog/categories").bodyOrThrow()

    suspend fun listProducts(
        categoryId: String? = null,
        topSelling: Boolean? = null,
        search: String? = null,
        vendorId: String? = null,
        page: Int = 1,
        limit: Int = 20,
    ): ProductPageDto =
        client.get("catalog/products") {
            categoryId?.let { parameter("categoryId", it) }
            topSelling?.let { parameter("topSelling", it) }
            search?.let { parameter("search", it) }
            vendorId?.let { parameter("vendorId", it) }
            parameter("page", page)
            parameter("limit", limit)
        }.bodyOrThrow()

    suspend fun getProduct(id: String): ProductDto = client.get("catalog/products/$id").bodyOrThrow()

    suspend fun listBanners(): List<BannerDto> = client.get("catalog/banners").bodyOrThrow()

    suspend fun listVendors(): List<VendorDto> = client.get("catalog/vendors").bodyOrThrow()

    suspend fun getVendor(slug: String): VendorDto = client.get("catalog/vendors/$slug").bodyOrThrow()
}
