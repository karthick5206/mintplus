import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class SignupDto {
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  @Length(1, 120)
  name!: string;

  @ApiProperty({ example: '9876543210', description: 'Required -- used for delivery contact' })
  @IsString()
  @Matches(/^[0-9+\s-]{7,15}$/, { message: 'mobile must be a valid phone number' })
  mobile!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gstin?: string;

  @ApiPropertyOptional({ description: 'Referral code of the inviting customer' })
  @IsOptional()
  @IsString()
  referralCode?: string;

  @ApiProperty({ minLength: 6, description: 'Required -- sign in uses email + password only' })
  @IsString()
  @Length(6, 72)
  password!: string;
}
