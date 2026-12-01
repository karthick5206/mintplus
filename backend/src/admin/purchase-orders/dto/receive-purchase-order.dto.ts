import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsString, Min, ValidateNested } from 'class-validator';

export class ReceivePurchaseOrderLineInput {
  @ApiProperty()
  @IsString()
  itemId!: string;

  /** Quantity received in *this* call -- added to whatever was already received, so partial
   * receipt across multiple deliveries just means calling this endpoint again. */
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  receivedQty!: number;
}

export class ReceivePurchaseOrderDto {
  @ApiProperty({ type: [ReceivePurchaseOrderLineInput] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReceivePurchaseOrderLineInput)
  lines!: ReceivePurchaseOrderLineInput[];
}
