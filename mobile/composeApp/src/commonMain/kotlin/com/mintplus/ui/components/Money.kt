package com.mintplus.ui.components

import kotlin.math.abs
import kotlin.math.roundToLong

/**
 * Formats a rupee amount the way Indian shoppers read it: "₹1,714", "₹1,23,456.50".
 * Paise are shown only when there are any, so "₹195" never becomes "₹195.0" and floating-point
 * noise like 194.99550000000002 can never reach the screen.
 */
fun formatRupees(amount: Double): String {
    val totalPaise = (abs(amount) * 100).roundToLong()
    val rupees = totalPaise / 100
    val paise = totalPaise % 100
    val sign = if (amount < 0 && totalPaise != 0L) "−" else ""
    val grouped = groupIndian(rupees.toString())
    return if (paise == 0L) "$sign₹$grouped" else "$sign₹$grouped.${paise.toString().padStart(2, '0')}"
}

/** Whole-rupee amount, rounded: for "You save ₹5" style badges where paise add noise. */
fun formatRupeesRounded(amount: Double): String = formatRupees(amount.roundToLong().toDouble())

private fun groupIndian(digits: String): String {
    if (digits.length <= 3) return digits
    val lastThree = digits.takeLast(3)
    val rest = digits.dropLast(3)
    val restGrouped = rest.reversed().chunked(2).joinToString(",").reversed()
    return "$restGrouped,$lastThree"
}
