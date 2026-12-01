import { BadRequestException, Controller, Post, UploadedFile, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { optimizeImageBuffer } from '../../common/image-optimize.util.js';
import { imageFileFilter, MAX_IMAGE_FILE_SIZE } from '../../common/upload.util.js';

const MAX_FILES = 10;
const UPLOAD_DIR = './uploads/products';

const storage = memoryStorage();

async function optimizeAndSave(buffer: Buffer): Promise<string> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const optimized = await optimizeImageBuffer(buffer);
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
  @UseInterceptors(FileInterceptor('file', { storage, fileFilter: imageFileFilter, limits: { fileSize: MAX_IMAGE_FILE_SIZE } }))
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
    FilesInterceptor('files', MAX_FILES, { storage, fileFilter: imageFileFilter, limits: { fileSize: MAX_IMAGE_FILE_SIZE } }),
  )
  async uploadImages(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }
    const filenames = await Promise.all(files.map((file) => optimizeAndSave(file.buffer)));
    return { urls: filenames.map((filename) => `/uploads/products/${filename}`) };
  }
}
