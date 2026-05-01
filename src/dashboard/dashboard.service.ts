import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const [totalInvoices, installationsCount, lowStockProducts, customersCount, invoiceItems] = await Promise.all([
      this.prisma.invoice.aggregate({
        where: { status: { not: 'RETURNED' } },
        _sum: { total: true },
      }),
      this.prisma.installation.count(),
      this.prisma.product.count({
        where: { quantity: { lt: 5 } },
      }),
      this.prisma.customer.count(),
      this.prisma.invoiceItem.findMany({
        where: { invoice: { status: { not: 'RETURNED' } } },
        include: { product: true }
      })
    ]);

    const totalProfit = invoiceItems.reduce((sum, item) => {
      const profitPerUnit = item.price - (item.product?.costPrice || 0);
      return sum + (profitPerUnit * item.quantity) - item.discount;
    }, 0);

    return {
      totalSales: totalInvoices._sum.total || 0,
      totalProfit,
      installationsCount,
      lowStockCount: lowStockProducts,
      customersCount,
    };
  }
}
