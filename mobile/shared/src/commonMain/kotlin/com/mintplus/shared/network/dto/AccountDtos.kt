package com.mintplus.shared.network.dto

import kotlinx.serialization.Serializable

@Serializable
data class AccountMenuDto(
    val id: String,
    val menuName: String,
    val menuCode: String,
    val isActive: Boolean = true,
    val sortOrder: Int = 0,
)

@Serializable
data class UpdateProfileRequest(
    val name: String? = null,
    val email: String? = null,
    val profileImageUrl: String? = null,
)

@Serializable
data class RewardsDto(val rewardPoints: Double, val referralCode: String)
