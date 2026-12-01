import { Body, Controller, Delete, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { PushService } from './push.service.js';
import { RegisterDeviceTokenDto } from './dto/register-device-token.dto.js';

@ApiTags('push')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('push')
export class PushController {
  constructor(private readonly pushService: PushService) {}

  @Post('register')
  register(@CurrentCustomer() customer: Customer, @Body() dto: RegisterDeviceTokenDto) {
    return this.pushService.registerToken(customer.id, dto.token, dto.platform);
  }

  // Token in the path (not a body), matching every other delete-by-id route in this API --
  // FCM/web-push tokens are URL-safe strings, same as the UUIDs used elsewhere here.
  @Delete('unregister/:token')
  unregister(@Param('token') token: string) {
    return this.pushService.unregisterToken(token);
  }
}
