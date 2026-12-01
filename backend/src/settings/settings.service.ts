import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAppVersion(platform: 'android' | 'ios', version: string) {
    const config = await this.prisma.appConfig.findFirst();
    const minVersion = platform === 'ios' ? config?.minIosVersion : config?.minAndroidVersion;
    const forceUpdate = Boolean(
      config?.forceUpdate && minVersion && compareVersions(version, minVersion) < 0,
    );
    return { minVersion: minVersion ?? version, forceUpdate };
  }

  async getShopConfig() {
    const vendor = await this.prisma.vendor.findFirst({ orderBy: { createdAt: 'asc' } });
    return { showGst: vendor?.showGst ?? true, showDelivery: vendor?.showDelivery ?? true };
  }
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
