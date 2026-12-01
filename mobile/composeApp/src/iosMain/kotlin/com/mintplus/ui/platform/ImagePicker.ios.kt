package com.mintplus.ui.platform

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import com.mintplus.shared.media.PickedImage
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.usePinned
import platform.Foundation.NSData
import platform.Foundation.NSItemProviderReading
import platform.Foundation.dataWithBytes
import platform.PhotosUI.PHPickerConfiguration
import platform.PhotosUI.PHPickerFilter
import platform.PhotosUI.PHPickerResult
import platform.PhotosUI.PHPickerViewController
import platform.PhotosUI.PHPickerViewControllerDelegateProtocol
import platform.UIKit.UIApplication
import platform.UIKit.UIImage
import platform.UIKit.UIImageJPEGRepresentation
import platform.darwin.NSObject

// Not build-verified from this session (no Mac/Xcode available) -- written to compile in
// principle against PhotosUI's PHPicker API, matching how the shared module handles the rest of
// the iOS surface. Verify on a Mac before shipping.
@OptIn(ExperimentalForeignApi::class)
@Composable
actual fun rememberImagePicker(): (onPicked: (List<PickedImage>) -> Unit) -> Unit {
    return remember {
        { onPicked ->
            var config = PHPickerConfiguration()
            config.selectionLimit = MAX_PICKER_IMAGES.toLong()
            config.filter = PHPickerFilter.imagesFilter()

            val picker = PHPickerViewController(configuration = config)
            val delegate = object : NSObject(), PHPickerViewControllerDelegateProtocol {
                override fun picker(picker: PHPickerViewController, didFinishPicking: List<*>) {
                    picker.dismissViewControllerAnimated(true, completion = null)
                    val results = didFinishPicking.filterIsInstance<PHPickerResult>()
                    if (results.isEmpty()) {
                        onPicked(emptyList())
                        return
                    }
                    var remaining = results.size
                    val picked = mutableListOf<PickedImage>()
                    results.forEachIndexed { index, result ->
                        result.itemProvider.loadObjectOfClass(UIImage::class as NSItemProviderReading, { image, _ ->
                            (image as? UIImage)?.let { uiImage ->
                                val jpeg = UIImageJPEGRepresentation(uiImage, 0.85)
                                jpeg?.let {
                                    picked.add(
                                        PickedImage(
                                            bytes = it.toByteArray(),
                                            filename = "photo-$index.jpg",
                                            mimeType = "image/jpeg",
                                        ),
                                    )
                                }
                            }
                            remaining -= 1
                            if (remaining == 0) onPicked(picked)
                        })
                    }
                }
            }
            picker.delegate = delegate
            UIApplication.sharedApplication.keyWindow?.rootViewController
                ?.presentViewController(picker, animated = true, completion = null)
        }
    }
}

@OptIn(ExperimentalForeignApi::class)
private fun NSData.toByteArray(): ByteArray {
    val size = this.length.toInt()
    val bytes = ByteArray(size)
    if (size > 0) {
        bytes.usePinned { pinned ->
            platform.posix.memcpy(pinned.addressOf(0), this.bytes, this.length)
        }
    }
    return bytes
}
