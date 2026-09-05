import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service.js';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('app-version')
  getAppVersion(@Query('platform') platform: 'android' | 'ios' = 'android', @Query('version') version = '0.0.0') {
    return this.settingsService.getAppVersion(platform, version);
  }

  @Get('shop')
  getShopConfig() {
    return this.settingsService.getShopConfig();
  }
}
