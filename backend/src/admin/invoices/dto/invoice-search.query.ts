import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsOptional } from 'class-validator';

export class InvoiceSearchQuery {
  @ApiPropertyOptional({ description: 'Defaults to 30 days before "to"' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ description: 'Defaults to now' })
  @IsOptional()
  @IsISO8601()
  to?: string;

  @ApiPropertyOptional({ enum: ['all', 'active', 'cancelled'], description: 'Defaults to "all"' })
  @IsOptional()
  @IsIn(['all', 'active', 'cancelled'])
  status?: 'all' | 'active' | 'cancelled';
}
