import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { AdminRole, VendorStatus } from '@prisma/client';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AdminJwtPayload } from '../admin/auth/jwt-payload.interface.js';

export interface SellerUser {
  id: string;
  email: string;
  name: string;
  vendorId: string;
  vendorName: string;
}

/** Accepts only VENDOR logins whose vendor is approved. Every seller endpoint scopes its queries
 * by `vendorId` from here, never from the request, so a seller can only ever see its own data. */
@Injectable()
export class SellerJwtStrategy extends PassportStrategy(Strategy, 'seller-jwt') {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('ADMIN_JWT_SECRET'),
    });
  }

  async validate(payload: AdminJwtPayload): Promise<SellerUser> {
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub }, include: { vendor: true } });
    if (!user || user.role !== AdminRole.VENDOR || !user.vendorId || !user.vendor) {
      throw new UnauthorizedException('Seller account not found');
    }
    if (user.vendor.status !== VendorStatus.APPROVED) {
      throw new UnauthorizedException('This seller account is not active. Please contact Mint+.');
    }
    return { id: user.id, email: user.email, name: user.name, vendorId: user.vendorId, vendorName: user.vendor.name };
  }
}
