package com.mintplus

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.fragment.app.FragmentActivity
import com.mintplus.ui.App

// FragmentActivity (not plain ComponentActivity) because androidx.biometric.BiometricPrompt
// hosts its system dialog as a DialogFragment and requires a FragmentActivity/Fragment host.
class MainActivity : FragmentActivity() {
    private val requestNotificationPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        // Must run before super.onCreate: shows the blue launch screen, then switches to Theme.MintPlus.
        installSplashScreen()
        super.onCreate(savedInstanceState)
        setContent {
            App()
        }
        // Android 13+ shows no push notification at all until this is explicitly granted --
        // token registration itself doesn't need it, only actually displaying a notification does.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestNotificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
}
