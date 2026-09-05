import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const DEV_ADMIN_EMAIL = 'admin@vaidhika.in';
const DEV_ADMIN_PASSWORD = 'ChangeMe123!';

async function main() {
  await prisma.adminUser.upsert({
    where: { email: DEV_ADMIN_EMAIL },
    update: {},
    create: {
      email: DEV_ADMIN_EMAIL,
      passwordHash: await bcrypt.hash(DEV_ADMIN_PASSWORD, 10),
      name: 'MintPlus Admin',
      role: 'ADMIN',
    },
  });
  const vendor = await prisma.vendor.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'MintPlus',
      showGst: true,
      showDelivery: true,
    },
  });

  await prisma.appConfig.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      minAndroidVersion: '1.0.0',
      minIosVersion: '1.0.0',
      forceUpdate: false,
    },
  });

  const groceriesData = {
    vendorId: vendor.id,
    name: 'Groceries',
    imageUrl: 'https://placehold.co/200x200.png?text=Groceries',
  };
  const groceries = await prisma.category.upsert({
    where: { id: '00000000-0000-0000-0000-000000000010' },
    update: groceriesData,
    create: { id: '00000000-0000-0000-0000-000000000010', ...groceriesData },
  });

  const snacksData = {
    vendorId: vendor.id,
    name: 'Snacks',
    imageUrl: 'https://placehold.co/200x200.png?text=Snacks',
  };
  const snacks = await prisma.category.upsert({
    where: { id: '00000000-0000-0000-0000-000000000011' },
    update: snacksData,
    create: { id: '00000000-0000-0000-0000-000000000011', ...snacksData },
  });

  const products = [
    {
      id: '00000000-0000-0000-0000-000000000100',
      categoryId: groceries.id,
      name: 'Basmati Rice 5kg',
      description: 'Premium long-grain basmati rice.',
      price: 450,
      mrp: 500,
      offerAmount: 50,
      cgst: 2.5,
      sgst: 2.5,
      deliveryCost: 20,
      units: '5 kg',
      logoUrl: 'https://placehold.co/300x300.png?text=Rice',
      isTopSelling: true,
    },
    {
      id: '00000000-0000-0000-0000-000000000101',
      categoryId: groceries.id,
      name: 'Toor Dal 1kg',
      description: 'Split pigeon peas.',
      price: 140,
      mrp: 160,
      offerAmount: 20,
      cgst: 0,
      sgst: 0,
      deliveryCost: 10,
      units: '1 kg',
      logoUrl: 'https://placehold.co/300x300.png?text=Dal',
      isTopSelling: true,
    },
    {
      id: '00000000-0000-0000-0000-000000000102',
      categoryId: snacks.id,
      name: 'Masala Peanuts 200g',
      description: 'Crunchy spiced peanuts.',
      price: 60,
      mrp: 70,
      offerAmount: 10,
      cgst: 6,
      sgst: 6,
      deliveryCost: 10,
      units: '200 g',
      logoUrl: 'https://placehold.co/300x300.png?text=Peanuts',
      isTopSelling: false,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: { ...product, vendorId: vendor.id },
      create: { ...product, vendorId: vendor.id },
    });
  }

  await prisma.coupon.upsert({
    where: { code: 'WELCOME50' },
    update: {},
    create: {
      code: 'WELCOME50',
      name: 'Welcome Offer',
      description: 'Flat 50 off on your first order',
      minAmount: 200,
      offerAmount: 50,
      isActive: true,
    },
  });

  await prisma.accountMenu.upsert({
    where: { menuCode: 'MY_ORDERS' },
    update: {},
    create: { menuName: 'My Orders', menuCode: 'MY_ORDERS', sortOrder: 1 },
  });
  await prisma.accountMenu.upsert({
    where: { menuCode: 'WISHLIST' },
    update: {},
    create: { menuName: 'Wishlist', menuCode: 'WISHLIST', sortOrder: 2 },
  });
  await prisma.accountMenu.upsert({
    where: { menuCode: 'ADDRESSES' },
    update: {},
    create: { menuName: 'Shipping Addresses', menuCode: 'ADDRESSES', sortOrder: 3 },
  });
  await prisma.accountMenu.upsert({
    where: { menuCode: 'PROFILE' },
    update: {},
    create: { menuName: 'Manage Profile', menuCode: 'PROFILE', sortOrder: 4 },
  });
  await prisma.accountMenu.upsert({
    where: { menuCode: 'REFER_FRIEND' },
    update: {},
    create: { menuName: 'Refer a Friend', menuCode: 'REFER_FRIEND', sortOrder: 5 },
  });
  await prisma.accountMenu.upsert({
    where: { menuCode: 'HELP_SUPPORT' },
    update: {},
    create: { menuName: 'Help & Support', menuCode: 'HELP_SUPPORT', sortOrder: 6 },
  });

  console.log('Seed complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
