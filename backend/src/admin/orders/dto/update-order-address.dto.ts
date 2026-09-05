import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class UpdateOrderAddressDto {
  @ApiProperty()
  @IsString()
  addressId!: string;
}
