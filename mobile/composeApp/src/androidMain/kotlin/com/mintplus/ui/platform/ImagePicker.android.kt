package com.mintplus.ui.platform

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.mintplus.shared.media.PickedImage

@Composable
actual fun rememberImagePicker(): (onPicked: (List<PickedImage>) -> Unit) -> Unit {
    val context = LocalContext.current
    var pendingCallback by remember { mutableStateOf<((List<PickedImage>) -> Unit)?>(null) }

    val launcher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickMultipleVisualMedia(MAX_PICKER_IMAGES),
    ) { uris ->
        val callback = pendingCallback
        pendingCallback = null
        callback?.invoke(uris.mapNotNull { readPickedImage(context, it) })
    }

    return remember {
        { onPicked ->
            pendingCallback = onPicked
            launcher.launch(
                PickVisualMediaRequest(
                    mediaType = ActivityResultContracts.PickVisualMedia.ImageOnly,
                ),
            )
        }
    }
}

private fun readPickedImage(context: Context, uri: Uri): PickedImage? {
    return runCatching {
        val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: return null
        val mimeType = context.contentResolver.getType(uri) ?: "image/jpeg"
        val filename = queryDisplayName(context, uri) ?: "photo-${System.currentTimeMillis()}.jpg"
        PickedImage(bytes = bytes, filename = filename, mimeType = mimeType)
    }.getOrNull()
}

private fun queryDisplayName(context: Context, uri: Uri): String? {
    context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
        val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
        if (index >= 0 && cursor.moveToFirst()) return cursor.getString(index)
    }
    return null
}
