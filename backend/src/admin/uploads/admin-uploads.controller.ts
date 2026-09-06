import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_FILES = 10;
const UPLOAD_DIR = './uploads/products';

// Catalog images are viewed as thumbnails, cards, and a lightbox zoom -- 1600px on the long
// edge covers all of those without shipping multi-megabyte phone-camera originals.
const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 82;

const storage = memoryStorage();

const fileFilter = (_req: unknown, file: Express.Multer.File, callback: (error: Error | null, accept: boolean) => void) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    callback(new BadRequestException('Only PNG, JPEG, WEBP or GIF images are allowed'), false);
    return;
  }
  callback(null, true);
};

/**
 * Re-encodes an uploaded image to WebP, downscaled to fit within MAX_DIMENSION and stripped of
 * EXIF/metadata, rather than storing the original upload as-is. `.rotate()` bakes in the EXIF
 * orientation *before* that metadata is dropped, so portrait phone photos don't end up sideways.
 */
async function optimizeAndSave(buffer: Buffer): Promise<string> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const optimized = await sharp(buffer)
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();
  const filename = `${randomUUID()}.webp`;
  await writeFile(`${UPLOAD_DIR}/${filename}`, optimized);
  return filename;
}

@ApiTags('admin-uploads')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/uploads')
export class AdminUploadsController {
  @Post('image')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const filename = await optimizeAndSave(file.buffer);
    return { url: `/uploads/products/${filename}` };
  }

  @Post('images')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES, { storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  async uploadImages(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }
    const filenames = await Promise.all(files.map((file) => optimizeAndSave(file.buffer)));
    return { urls: filenames.map((filename) => `/uploads/products/${filename}`) };
  }
}
