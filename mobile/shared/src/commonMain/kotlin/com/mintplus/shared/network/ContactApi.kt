package com.mintplus.shared.network

import com.mintplus.shared.media.PickedImage
import com.mintplus.shared.network.dto.SuccessResponse
import io.ktor.client.HttpClient
import io.ktor.client.request.forms.MultiPartFormDataContent
import io.ktor.client.request.forms.formData
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.http.Headers
import io.ktor.http.HttpHeaders
import io.ktor.http.append

/** No auth required server-side (the web storefront's landing page uses the same endpoint for
 * anonymous visitors), but on mobile this is only ever reached from My Account, so the customer
 * is always logged in and their name/email can be pre-filled. Multipart rather than JSON so
 * optional photo attachments can ride along in the same request. */
class ContactApi(private val client: HttpClient) {
    suspend fun submit(name: String, email: String, message: String, images: List<PickedImage>): SuccessResponse =
        client.post("contact") {
            setBody(
                MultiPartFormDataContent(
                    formData {
                        append("name", name)
                        append("email", email)
                        append("message", message)
                        images.forEach { image ->
                            append(
                                "images",
                                image.bytes,
                                Headers.build {
                                    append(HttpHeaders.ContentType, image.mimeType)
                                    // Must include `name="images"` -- setting our own Content-Disposition here
                                    // stops Ktor from adding its default one (which would carry the field
                                    // name), so leaving it out entirely drops the file from multer's parsing.
                                    append(HttpHeaders.ContentDisposition, "form-data; name=\"images\"; filename=\"${image.filename}\"")
                                },
                            )
                        }
                    },
                ),
            )
        }.bodyOrThrow()
}
