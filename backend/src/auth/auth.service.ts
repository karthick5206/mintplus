import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { OtpPurpose, type Customer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { toPublicCustomer } from '../common/customer.mapper.js';
import { generateOtpCode, generateReferralCode } from './auth.util.js';
import type { SignupDto } from './dto/signup.dto.js';
import type { RequestOtpDto } from './dto/request-otp.dto.js';
import type { VerifyOtpDto } from './dto/verify-otp.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { JwtAccessPayload } from './jwt-payload.interface.js';

const OTP_TTL_MINUTES = 5;
const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private async issueOtp(mobile: string, purpose: OtpPurpose, customerId?: string) {
    const code = generateOtpCode();
    const codeHash = await bcrypt.hash(code, BCRYPT_ROUNDS);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60_000);

    await this.prisma.otpCode.create({
      data: { mobile, purpose, codeHash, expiresAt, customerId },
    });

    // No SMS provider is wired up yet -- log for local/dev visibility and echo the
    // code back outside production so the mobile client can be exercised end-to-end.
    this.logger.log(`OTP for ${mobile} (${purpose}): ${code}`);
    const isProd = this.config.get<string>('NODE_ENV') === 'production';
    return isProd ? undefined : code;
  }

  async signup(dto: SignupDto) {
    const existing = await this.prisma.customer.findUnique({ where: { mobile: dto.mobile } });
    if (existing?.isOtpVerified) {
      throw new ConflictException('Mobile number is already registered');
    }

    let referredByCode: string | undefined;
    if (dto.referralCode) {
      const referrer = await this.prisma.customer.findUnique({
        where: { referralCode: dto.referralCode },
      });
      if (!referrer) {
        throw new BadRequestException('Invalid referral code');
      }
      referredByCode = dto.referralCode;
    }

    const passwordHash = dto.password ? await bcrypt.hash(dto.password, BCRYPT_ROUNDS) : undefined;

    const customer = existing
      ? await this.prisma.customer.update({
          where: { id: existing.id },
          data: { name: dto.name, email: dto.email, gstin: dto.gstin, passwordHash },
        })
      : await this.prisma.customer.create({
          data: {
            mobile: dto.mobile,
            name: dto.name,
            email: dto.email,
            gstin: dto.gstin,
            passwordHash,
            referralCode: await this.uniqueReferralCode(),
            referredByCode,
          },
        });

    const devOtp = await this.issueOtp(dto.mobile, OtpPurpose.SIGNUP, customer.id);
    return { customerId: customer.id, mobile: customer.mobile, devOtp };
  }

  private async uniqueReferralCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateReferralCode();
      const clash = await this.prisma.customer.findUnique({ where: { referralCode: code } });
      if (!clash) return code;
    }
    throw new Error('Could not allocate a unique referral code');
  }

  async requestOtp(dto: RequestOtpDto) {
    const customer = await this.prisma.customer.findUnique({ where: { mobile: dto.mobile } });
    if (!customer) {
      throw new BadRequestException('No account found for this mobile number');
    }
    const devOtp = await this.issueOtp(dto.mobile, dto.purpose, customer.id);
    return { mobile: dto.mobile, devOtp };
  }

  private async consumeOtp(mobile: string, code: string, purpose: OtpPurpose) {
    const otp = await this.prisma.otpCode.findFirst({
      where: { mobile, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp || otp.expiresAt < new Date()) {
      throw new UnauthorizedException('OTP has expired or was not requested');
    }
    const matches = await bcrypt.compare(code, otp.codeHash);
    if (!matches) {
      throw new UnauthorizedException('Incorrect OTP');
    }

    await this.prisma.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });

    const customer = await this.prisma.customer.findUnique({ where: { mobile } });
    if (!customer) {
      throw new BadRequestException('No account found for this mobile number');
    }
    return customer;
  }

  async verifyOtp(dto: VerifyOtpDto) {
    let customer = await this.consumeOtp(dto.mobile, dto.code, dto.purpose);

    if (dto.purpose === OtpPurpose.SIGNUP && !customer.isOtpVerified) {
      customer = await this.prisma.customer.update({
        where: { id: customer.id },
        data: { isOtpVerified: true },
      });
    }

    return this.issueTokens(customer);
  }

  async resetPassword(dto: ResetPasswordDto) {
    const customer = await this.consumeOtp(dto.mobile, dto.code, OtpPurpose.RESET_PASSWORD);
    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    const updated = await this.prisma.customer.update({ where: { id: customer.id }, data: { passwordHash } });
    return this.issueTokens(updated);
  }

  async login(dto: LoginDto) {
    const customer = await this.prisma.customer.findUnique({ where: { mobile: dto.mobile } });
    if (!customer?.passwordHash) {
      throw new UnauthorizedException('Invalid mobile number or password');
    }
    const matches = await bcrypt.compare(dto.password, customer.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid mobile number or password');
    }
    if (!customer.isOtpVerified) {
      throw new UnauthorizedException('Account is not verified yet');
    }
    return this.issueTokens(customer);
  }

  async refresh(refreshToken: string) {
    let payload: JwtAccessPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtAccessPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const stored = await this.prisma.refreshToken.findFirst({
      where: { customerId: payload.sub, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }
    const matches = await bcrypt.compare(refreshToken, stored.tokenHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });

    const customer = await this.prisma.customer.findUniqueOrThrow({ where: { id: payload.sub } });
    return this.issueTokens(customer);
  }

  async logout(customerId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { customerId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  private async issueTokens(customer: Customer) {
    const payload: JwtAccessPayload = { sub: customer.id, mobile: customer.mobile };

    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m') as JwtSignOptions['expiresIn'],
    });
    const refreshExpiresIn = this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '30d');
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: refreshExpiresIn as JwtSignOptions['expiresIn'],
    });

    const tokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);
    await this.prisma.refreshToken.create({
      data: {
        customerId: customer.id,
        tokenHash,
        expiresAt: new Date(Date.now() + parseDurationMs(refreshExpiresIn)),
      },
    });

    return { accessToken, refreshToken, customer: toPublicCustomer(customer) };
  }
}

function parseDurationMs(duration: string): number {
  const match = /^(\d+)([smhd])$/.exec(duration);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unitMs = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2] as 's' | 'm' | 'h' | 'd'];
  return value * unitMs;
}
