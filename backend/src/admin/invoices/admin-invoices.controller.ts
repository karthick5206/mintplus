import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminInvoicesService } from './admin-invoices.service.js';
import { InvoiceSearchQuery } from './dto/invoice-search.query.js';

@ApiTags('admin-invoices')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/invoices')
export class AdminInvoicesController {
  constructor(private readonly adminInvoicesService: AdminInvoicesService) {}

  @Get()
  list(@Query() query: InvoiceSearchQuery) {
    return this.adminInvoicesService.list(query.from, query.to, query.status);
  }

  @Get('bulk-pdf')
  async bulkPdf(@Query() query: InvoiceSearchQuery, @Res() res: Response) {
    await this.adminInvoicesService.bulkPdfZip(query.from, query.to, res, query.status);
  }

  @Get('summary-pdf')
  async summaryPdf(@Query() query: InvoiceSearchQuery, @Res() res: Response) {
    await this.adminInvoicesService.summaryPdf(query.from, query.to, query.status, res);
  }
}
