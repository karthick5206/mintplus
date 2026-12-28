import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class SellerChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  newPassword!: string;
}

/** What a seller may change on their own public shop page. The shop's link name (slug), business
 * name and approval stay with Mint+. null clears a field. */
export class SellerShopDto {
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  tagline?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  about?: string | null;

  /** Instagram handle without the @. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Matches(/^@?[A-Za-z0-9._]{1,30}$/, { message: 'Instagram must be a handle like sripadfoods' })
  instagram?: string | null;

  /** 10-digit Indian mobile number for the WhatsApp button. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Matches(/^[6-9][0-9]{9}$/, { message: 'WhatsApp must be a 10-digit mobile number' })
  whatsapp?: string | null;
}
