const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const invoiceId = 'ca9b112a-1184-446a-8575-018b5e5097f9';
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true }
  });
  console.log('Invoice found:', JSON.stringify(invoice, null, 2));
}

check().finally(() => prisma.$disconnect());
