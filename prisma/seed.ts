import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const guest = await prisma.customer.upsert({
    where: { id: 'guest-customer-id' },
    update: {},
    create: {
      id: 'guest-customer-id',
      name: 'عميل نقدي (كاش)',
      phone: '00000000',
      address: 'N/A'
    }
  });
  console.log('Guest customer created:', guest);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
