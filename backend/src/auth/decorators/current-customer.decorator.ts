import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Customer } from '@prisma/client';

export const CurrentCustomer = createParamDecorator((_data: unknown, ctx: ExecutionContext): Customer => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
