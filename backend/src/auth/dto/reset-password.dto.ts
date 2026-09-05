import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, Matches, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^[0-9]{6}$/, { message: 'code must be a 6 digit number' })
  code!: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  @Length(6, 72)
  newPassword!: string;
}
