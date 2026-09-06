import { Controller, ForbiddenException, Get, Header, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InvoiceService } from './invoice.service.js';

/**
 * Deliberately unauthenticated: the signed, short-lived `token` query param is the auth
 * mechanism here, not a session -- this is what lets a plain browser tab or the mobile app's
 * external-browser opener display the invoice without carrying a Bearer header.
 */
@ApiTags('invoices')
@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Get(':id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async view(@Param('id') id: string, @Query('token') token?: string) {
    if (!token || !this.invoiceService.verifyToken(id, token)) {
      throw new ForbiddenException('Invalid or expired invoice link');
    }
    return this.invoiceService.renderDocument(id);
  }
}
