package com.mintplus.view;

import android.app.Application;

import com.google.firebase.crashlytics.FirebaseCrashlytics;
import com.google.firebase.messaging.FirebaseMessaging;
import com.mintplus.di.modules.PreferenceManager;

import dagger.hilt.android.HiltAndroidApp;
import rx_activity_result2.RxActivityResult;

@HiltAndroidApp
public class mintApplication extends Application {

    FirebaseCrashlytics mAppCrashlytics;

    @Override
    public void onCreate() {
        super.onCreate();

        mAppCrashlytics = FirebaseCrashlytics.getInstance();
        mAppCrashlytics.log("Testing Firebasecrashs");
        mAppCrashlytics.setCrashlyticsCollectionEnabled(true);
        PreferenceManager.getPrefInstance(getBaseContext());

        RxActivityResult.register(this);
//        ViewPump.init(ViewPump.builder()
//                .addInterceptor(new CalligraphyInterceptor(
//                        new CalligraphyConfig.Builder()
//                                .setDefaultFontPath("fonts/proxima_nova.ttf")
//                                .setFontAttrId(R.attr.fontPath)
//                                .build()))
//                .build());
        FirebaseMessaging.getInstance().setAutoInitEnabled(true);
//        if (BuildConfig.DEBUG)
//            Stetho.initializeWithDefaults(this);
    }
}
