import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RejectProductDto {
  @ApiProperty({ description: 'What the seller needs to fix' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  note!: string;
}
