import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AdminUser } from '@prisma/client';

export const CurrentAdmin = createParamDecorator((_data: unknown, ctx: ExecutionContext): AdminUser => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
