import type { Customer } from '@prisma/client';

export function toPublicCustomer(customer: Customer) {
  const { passwordHash: _passwordHash, ...publicFields } = customer;
  return publicFields;
}
