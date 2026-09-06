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
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_FILES = 10;

const storage = diskStorage({
  destination: './uploads/products',
  filename: (_req, file, callback) => {
    callback(null, `${randomUUID()}${extname(file.originalname)}`);
  },
});

const fileFilter = (_req: unknown, file: Express.Multer.File, callback: (error: Error | null, accept: boolean) => void) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    callback(new BadRequestException('Only PNG, JPEG, WEBP or GIF images are allowed'), false);
    return;
  }
  callback(null, true);
};

@ApiTags('admin-uploads')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/uploads')
export class AdminUploadsController {
  @Post('image')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }))
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    return { url: `/uploads/products/${file.filename}` };
  }

  @Post('images')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES, { storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  uploadImages(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }
    return { urls: files.map((file) => `/uploads/products/${file.filename}`) };
  }
}
