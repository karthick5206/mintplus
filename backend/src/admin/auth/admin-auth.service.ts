import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AdminRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { EmailService } from '../../email/email.service.js';
import { signToken, verifyToken } from '../../common/signed-token.util.js';
import type { AdminLoginDto } from './dto/admin-login.dto.js';
import type { AdminJwtPayload } from './jwt-payload.interface.js';

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

@Injectable()
export class AdminAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  async login(dto: AdminLoginDto) {
    const admin = await this.prisma.adminUser.findUnique({ where: { email: dto.email } });
    if (!admin) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const matches = await bcrypt.compare(dto.password, admin.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (admin.role === AdminRole.VENDOR) {
      throw new UnauthorizedException('This is a seller account. Sign in at the seller portal instead.');
    }

    const payload: AdminJwtPayload = { sub: admin.id, email: admin.email, role: admin.role };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow<string>('ADMIN_JWT_SECRET'),
      expiresIn: this.config.get<string>('ADMIN_JWT_EXPIRES_IN', '12h') as JwtSignOptions['expiresIn'],
    });

    return {
      accessToken,
      admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
    };
  }

  /** Always resolves the same way whether or not the email is registered -- the controller
   * returns one generic message either way, so this endpoint can't be used to enumerate which
   * addresses have an admin account. */
  async forgotPassword(email: string): Promise<void> {
    const admin = await this.prisma.adminUser.findUnique({ where: { email } });
    if (!admin || admin.role === AdminRole.VENDOR) return;

    const secret = this.config.getOrThrow<string>('ADMIN_JWT_SECRET');
    const token = signToken(admin.id, secret, RESET_TOKEN_TTL_MS);
    const adminBaseUrl = this.config.get<string>('ADMIN_BASE_URL', 'http://localhost:5173');
    const resetLink = `${adminBaseUrl}/reset-password?id=${admin.id}&token=${encodeURIComponent(token)}`;

    await this.emailService.sendAdminPasswordReset(admin.email, resetLink);
  }

  async resetPassword(adminId: string, token: string, newPassword: string): Promise<void> {
    const secret = this.config.getOrThrow<string>('ADMIN_JWT_SECRET');
    if (!verifyToken(token, adminId, secret)) {
      throw new UnauthorizedException('This reset link is invalid or has expired');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await this.prisma.adminUser.update({ where: { id: adminId }, data: { passwordHash } });
  }
}
