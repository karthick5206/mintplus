import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminReportsService } from './admin-reports.service.js';
import { ReportDateRangeQuery } from './dto/report-date-range.query.js';

@ApiTags('admin-reports')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/reports')
export class AdminReportsController {
  constructor(private readonly adminReportsService: AdminReportsService) {}

  @Get('gst')
  gstReport(@Query() query: ReportDateRangeQuery) {
    return this.adminReportsService.gstReport(query.from, query.to);
  }

  @Get('non-gst-sales')
  nonGstSalesReport(@Query() query: ReportDateRangeQuery) {
    return this.adminReportsService.nonGstSalesReport(query.from, query.to);
  }

  @Get('vendor-settlement')
  vendorSettlementReport(@Query() query: ReportDateRangeQuery) {
    return this.adminReportsService.vendorSettlementReport(query.from, query.to);
  }

  @Get('inventory-valuation')
  inventoryValuationReport() {
    return this.adminReportsService.inventoryValuationReport();
  }

  @Get('stock-movements')
  stockMovements(@Query() query: ReportDateRangeQuery) {
    return this.adminReportsService.stockMovements(query.from, query.to, query.productId);
  }
}
