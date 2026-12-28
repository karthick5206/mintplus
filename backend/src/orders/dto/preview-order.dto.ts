import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { OrderItemInput } from './create-order.dto.js';

export class PreviewOrderDto {
  @ApiProperty({ type: [OrderItemInput] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInput)
  items!: OrderItemInput[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  couponCode?: string;

  /** The chosen delivery address, so seller delivery rules can tell inside/outside Tamil Nadu. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  addressId?: string;
}
