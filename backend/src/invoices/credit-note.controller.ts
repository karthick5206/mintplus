import { Controller, ForbiddenException, Get, Header, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreditNoteService } from './credit-note.service.js';

/** Deliberately unauthenticated, same token-gated pattern as InvoiceController. */
@ApiTags('credit-notes')
@Controller('credit-notes')
export class CreditNoteController {
  constructor(private readonly creditNoteService: CreditNoteService) {}

  @Get(':id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async view(@Param('id') id: string, @Query('token') token?: string) {
    if (!token || !this.creditNoteService.verifyToken(id, token)) {
      throw new ForbiddenException('Invalid or expired credit note link');
    }
    return this.creditNoteService.renderDocument(id);
  }
}
