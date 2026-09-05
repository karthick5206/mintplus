import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsString, Min, ValidateNested } from 'class-validator';

export class OrderItemQuantityDto {
  @ApiProperty()
  @IsString()
  itemId!: string;

  @ApiProperty({ description: '0 removes the item from the order' })
  @IsInt()
  @Min(0)
  quantity!: number;
}

export class UpdateOrderItemsDto {
  @ApiProperty({ type: [OrderItemQuantityDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemQuantityDto)
  items!: OrderItemQuantityDto[];
}
