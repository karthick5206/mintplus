package com.mintplus.ui.platform

import androidx.compose.runtime.Composable
import com.mintplus.shared.media.PickedImage

/** Launches the platform's native photo picker (Android Photo Picker / iOS PHPicker), reading
 * each selected image fully into memory. Returns a function taking a callback invoked once the
 * user has finished picking (up to MAX_PICKER_IMAGES); callers are responsible for enforcing any
 * additional running-total cap when merging with images already picked. */
const val MAX_PICKER_IMAGES = 5

@Composable
expect fun rememberImagePicker(): (onPicked: (List<PickedImage>) -> Unit) -> Unit
