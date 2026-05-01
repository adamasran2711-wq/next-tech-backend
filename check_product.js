const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const productId = 'fb62370d-fc77-4494-9f4b-92dcf44c954e';
  const product = await prisma.product.findUnique({
    where: { id: productId }
  });
  console.log('Product found:', JSON.stringify(product, null, 2));
}

check().finally(() => prisma.$disconnect());
