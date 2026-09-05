import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class SignupDto {
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @Matches(/^[0-9]{10}$/, { message: 'mobile must be a 10 digit number' })
  mobile!: string;

  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  @Length(1, 120)
  name!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  gstin?: string;

  @ApiProperty({ required: false, description: 'Referral code of the inviting customer' })
  @IsOptional()
  @IsString()
  referralCode?: string;

  @ApiProperty({ required: false, minLength: 6 })
  @IsOptional()
  @IsString()
  @Length(6, 72)
  password?: string;
}
