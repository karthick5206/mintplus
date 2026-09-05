package com.mintplus.shared.network

class ApiException(message: String, val statusCode: Int) : Exception(message)
