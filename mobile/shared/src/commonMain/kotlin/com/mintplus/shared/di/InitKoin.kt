package com.mintplus.shared.di

import org.koin.core.KoinApplication
import org.koin.core.context.startKoin
import org.koin.dsl.KoinAppDeclaration

fun initKoin(platformDeclaration: KoinAppDeclaration? = null): KoinApplication = startKoin {
    platformDeclaration?.invoke(this)
    modules(platformModule, commonModule)
}
