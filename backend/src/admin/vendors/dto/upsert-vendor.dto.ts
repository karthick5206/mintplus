import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsEnum, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { VendorStatus } from '@prisma/client';

export class UpsertVendorDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gstin?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessAddress?: string;

  @ApiPropertyOptional({ enum: VendorStatus })
  @IsOptional()
  @IsEnum(VendorStatus)
  status?: VendorStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showGst?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showDelivery?: boolean;

  /** Lowercase letters, digits and dashes: becomes mintplus.co.in/store/<slug>. */
  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'slug may only use lowercase letters, numbers and dashes' })
  @MaxLength(40)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  tagline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  about?: string;

  /** Instagram handle without the @. */
  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[A-Za-z0-9._]{1,30}$/, { message: 'instagram must be a handle like sripadfoods' })
  instagram?: string;

  /** 10-digit Indian mobile number used for the WhatsApp chat button. */
  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[6-9][0-9]{9}$/, { message: 'whatsapp must be a 10-digit mobile number' })
  whatsapp?: string;

  /** Seller delivery rule -- see common/delivery-rule.dto.ts. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  deliveryRuleEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10000)
  deliveryCharge?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000000)
  freeDeliveryAbove?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10000)
  outsideTnCharge?: number;

  /** Smallest order a customer can place from this seller; null = no minimum. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000000)
  minOrderAmount?: number | null;
}
