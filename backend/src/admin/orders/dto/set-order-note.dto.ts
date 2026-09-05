import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class SetOrderNoteDto {
  @ApiProperty()
  @IsString()
  note!: string;
}
