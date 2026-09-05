import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';

export class AdjustRewardsDto {
  @ApiProperty({ description: 'Delta to apply to the customer\'s reward points (can be negative)' })
  @IsNumber()
  delta!: number;
}
