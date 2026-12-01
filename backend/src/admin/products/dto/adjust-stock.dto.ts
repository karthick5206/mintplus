import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, MinLength, NotEquals } from 'class-validator';

export class AdjustStockDto {
  /** Signed -- positive adds stock, negative removes it. */
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @NotEquals(0)
  quantity!: number;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  reason!: string;
}
