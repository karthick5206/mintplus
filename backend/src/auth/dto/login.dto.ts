import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @Matches(/^[0-9]{10}$/, { message: 'mobile must be a 10 digit number' })
  mobile!: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  password!: string;
}
