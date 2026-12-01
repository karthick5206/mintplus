import sharp from 'sharp';

const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 82;

/** Re-encodes an uploaded image to WebP, downscaled to fit within MAX_DIMENSION and stripped of
 * EXIF/metadata. `.rotate()` bakes in the EXIF orientation *before* that metadata is dropped, so
 * portrait phone photos don't end up sideways. Pure in-memory transform -- callers decide whether
 * the result gets written to disk or, e.g., attached directly to an email. */
export async function optimizeImageBuffer(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer)
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();
}
