package com.mintplus.ui.screens.auth

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.mintplus.ui.components.PrimaryButton
import com.mintplus.ui.theme.MintSpacing

@Composable
fun AppUpdateScreen(minVersion: String, onUpdateClick: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().padding(MintSpacing.lg),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = androidx.compose.foundation.layout.Arrangement.Center,
    ) {
        Text("Update required", style = MaterialTheme.typography.headlineMedium)
        Text(
            "You're on an older version of MintPlus. Please update to version $minVersion or later to continue.",
            style = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.padding(top = MintSpacing.sm, bottom = MintSpacing.lg),
        )
        PrimaryButton(text = "Update now", onClick = onUpdateClick)
    }
}
