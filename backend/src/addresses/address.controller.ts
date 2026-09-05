import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { AddressService } from './address.service.js';
import { UpsertAddressDto } from './dto/upsert-address.dto.js';

@ApiTags('addresses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('addresses')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get()
  list(@CurrentCustomer() customer: Customer) {
    return this.addressService.list(customer.id);
  }

  @Post()
  create(@CurrentCustomer() customer: Customer, @Body() dto: UpsertAddressDto) {
    return this.addressService.create(customer.id, dto);
  }

  @Patch(':id')
  update(@CurrentCustomer() customer: Customer, @Param('id') id: string, @Body() dto: UpsertAddressDto) {
    return this.addressService.update(customer.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentCustomer() customer: Customer, @Param('id') id: string) {
    return this.addressService.remove(customer.id, id);
  }
}
