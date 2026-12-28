import { createParamDecorator, Injectable, type ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { SellerUser } from './seller-jwt.strategy.js';

@Injectable()
export class SellerJwtAuthGuard extends AuthGuard('seller-jwt') {}

export const CurrentSeller = createParamDecorator((_data: unknown, ctx: ExecutionContext): SellerUser => {
  return ctx.switchToHttp().getRequest().user;
});
