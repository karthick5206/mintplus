package com.mintplus.shared.di

import android.content.Context
import com.mintplus.shared.cache.DatabaseDriverFactory
import com.russhwolf.settings.SharedPreferencesSettings
import com.russhwolf.settings.Settings
import org.koin.android.ext.koin.androidContext
import org.koin.dsl.module

actual val platformModule = module {
    single<Settings> {
        val context: Context = androidContext()
        SharedPreferencesSettings(context.getSharedPreferences("mintplus_settings", Context.MODE_PRIVATE))
    }
    single { DatabaseDriverFactory(androidContext()) }
}
