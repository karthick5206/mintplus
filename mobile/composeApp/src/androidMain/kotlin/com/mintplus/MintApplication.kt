package com.mintplus

import android.app.Application
import com.mintplus.push.PushChannel
import com.mintplus.shared.di.initKoin
import com.mintplus.ui.di.uiModule
import com.mintplus.ui.initImageLoader
import org.koin.android.ext.koin.androidContext
import org.koin.android.ext.koin.androidLogger

class MintApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        initKoin {
            androidLogger()
            androidContext(this@MintApplication)
            modules(uiModule)
        }
        initImageLoader()
        PushChannel.ensureCreated(this)
    }
}
