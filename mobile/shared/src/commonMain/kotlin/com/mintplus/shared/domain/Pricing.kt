package com.mintplus.shared.domain

import com.mintplus.shared.network.dto.ProductDto

/** Total tax rate (CGST + SGST + IGST) applied on top of a product's price. */
val ProductDto.taxRate: Double get() = cgst + sgst + igst

/** Price including GST, computed from the product's CGST/SGST/IGST percentages. */
val ProductDto.priceWithTax: Double get() = price * (1 + taxRate / 100)
