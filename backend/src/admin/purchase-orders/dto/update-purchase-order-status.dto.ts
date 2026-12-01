import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

/** Only these three are settable directly -- RECEIVED/PARTIALLY_RECEIVED are derived automatically
 * from received quantities by the receive() action, never set by hand. */
export class UpdatePurchaseOrderStatusDto {
  @ApiProperty({ enum: ['DRAFT', 'ORDERED', 'CANCELLED'] })
  @IsIn(['DRAFT', 'ORDERED', 'CANCELLED'])
  status!: 'DRAFT' | 'ORDERED' | 'CANCELLED';
}
