import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService) {}

  async create(createInvoiceDto: any) {
    // Expected DTO: { customerId, items: [{ productId, quantity, price, discount }], paidAmount, status }
    return this.prisma.$transaction(async (tx) => {
      let total = 0;
      
      // Calculate total and deduct stock
      for (const item of createInvoiceDto.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || product.quantity < item.quantity) {
          throw new BadRequestException(`Insufficient stock for product ${product?.name || item.productId}`);
        }
        
        // Deduct stock
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: product.quantity - item.quantity },
        });

        const lineTotal = (item.price * item.quantity) - (item.discount || 0);
        total += lineTotal;
      }

      // Create invoice
      const invoice = await tx.invoice.create({
        data: {
          customerId: createInvoiceDto.customerId,
          total,
          paidAmount: createInvoiceDto.paidAmount || 0,
          status: createInvoiceDto.status || 'UNPAID',
          items: {
            create: createInvoiceDto.items.map((item: any) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
              discount: item.discount || 0,
            }))
          }
        },
        include: { items: { include: { product: true } }, customer: true }
      });

      return invoice;
    });
  }

  findAll() {
    return this.prisma.invoice.findMany({ include: { customer: true, items: { include: { product: true } } } });
  }

  findOne(id: string) {
    return this.prisma.invoice.findUnique({ where: { id }, include: { customer: true, items: { include: { product: true } } } });
  }

  update(id: string, updateInvoiceDto: UpdateInvoiceDto) {
    return this.prisma.invoice.update({ where: { id }, data: updateInvoiceDto as any });
  }

  remove(id: string) {
    return this.prisma.invoice.delete({ where: { id } });
  }

  async returnInvoice(id: string) {
    console.log(`[InvoiceService] Returning invoice: ${id}`);
    return this.prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findUnique({
        where: { id },
        include: { items: true }
      });

      if (!invoice) throw new BadRequestException('Invoice not found');
      if (invoice.status === 'RETURNED') throw new BadRequestException('Invoice already returned');

      // Restore stock
      for (const item of invoice.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { increment: item.quantity } }
        });
      }

      return tx.invoice.update({
        where: { id },
        data: { status: 'RETURNED' },
        include: { items: true }
      });
    });
  }

  async returnItem(invoiceId: string, itemId: string) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.invoiceItem.findUnique({
        where: { id: itemId },
        include: { invoice: true }
      });

      if (!item || item.invoiceId !== invoiceId) throw new BadRequestException('Item not found');
      if (item.invoice.status === 'RETURNED') throw new BadRequestException('Invoice already returned');

      // Update product stock
      await tx.product.update({
        where: { id: item.productId },
        data: { quantity: { increment: item.quantity } }
      });

      // Update invoice total
      const lineTotal = (item.price * item.quantity) - item.discount;
      
      // Delete the item
      await tx.invoiceItem.delete({ where: { id: itemId } });

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoiceId },
        data: { 
          total: { decrement: lineTotal },
          // If no more items, mark as returned?
        },
        include: { items: true }
      });

      if (updatedInvoice.items.length === 0) {
        await tx.invoice.update({
          where: { id: invoiceId },
          data: { status: 'RETURNED' }
        });
      }

      return tx.invoice.findUnique({
        where: { id: invoiceId },
        include: { items: { include: { product: true } } }
      });
    });
  }

  findByCustomer(customerId: string) {
    return this.prisma.invoice.findMany({
      where: { customerId },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' }
    });
  }
}
