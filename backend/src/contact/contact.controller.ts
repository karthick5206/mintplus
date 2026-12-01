import { Body, Controller, Post, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { optimizeImageBuffer } from '../common/image-optimize.util.js';
import { imageFileFilter, MAX_IMAGE_FILE_SIZE } from '../common/upload.util.js';
import { EmailService } from '../email/email.service.js';
import { ContactUsDto } from './dto/contact-us.dto.js';

const MAX_IMAGES = 5;

/** No auth guard -- the contact form has to work for anonymous storefront visitors (landing
 * page) as well as logged-in customers, who just get their name/email pre-filled client-side. */
@ApiTags('contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly emailService: EmailService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('images', MAX_IMAGES, {
      storage: memoryStorage(),
      fileFilter: imageFileFilter,
      limits: { fileSize: MAX_IMAGE_FILE_SIZE },
    }),
  )
  async submit(@Body() dto: ContactUsDto, @UploadedFiles() images: Express.Multer.File[] = []) {
    const attachments = await Promise.all(
      images.map(async (image) => ({
        filename: `${image.originalname.replace(/\.[^.]+$/, '')}.webp`,
        content: await optimizeImageBuffer(image.buffer),
        mimeType: 'image/webp',
      })),
    );
    await this.emailService.sendContactUsMessage(dto.name, dto.email, dto.message, attachments);
    return { success: true };
  }
}
