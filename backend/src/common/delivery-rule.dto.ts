import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, Max, Min } from 'class-validator';

/** A seller's delivery rule, as sellers (seller portal) and admins (vendor form) set it. */
export class DeliveryRuleDto {
  @ApiProperty()
  @IsBoolean()
  deliveryRuleEnabled!: boolean;

  /** Inside Tamil Nadu, per order from this seller. */
  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10000)
  deliveryCharge!: number;

  /** Free delivery inside Tamil Nadu when the seller's items come to more than this; null = never free. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000000)
  freeDeliveryAbove?: number | null;

  /** Outside Tamil Nadu (courier), per order from this seller. */
  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10000)
  outsideTnCharge!: number;

  /** Smallest order (this seller's items) a customer can place; null/absent = no minimum. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000000)
  minOrderAmount?: number | null;
}
