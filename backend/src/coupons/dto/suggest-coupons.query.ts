import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';

export class SuggestCouponsQuery {
  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  orderAmount!: number;
}
