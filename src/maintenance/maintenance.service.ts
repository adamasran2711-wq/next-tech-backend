import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { UpdateMaintenanceDto } from './dto/update-maintenance.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MaintenanceService {
  constructor(private prisma: PrismaService) {}

  async create(createMaintenanceDto: any) {
    return this.prisma.$transaction(async (tx) => {
      // Deduct stock if spare parts (items) provided
      if (createMaintenanceDto.items && createMaintenanceDto.items.length > 0) {
        for (const item of createMaintenanceDto.items) {
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (!product || product.quantity < item.quantity) {
            throw new BadRequestException(`Insufficient stock for product ${product?.name || item.productId}`);
          }
          await tx.product.update({
            where: { id: item.productId },
            data: { quantity: product.quantity - item.quantity },
          });
        }
      }

      return tx.maintenance.create({
        data: {
          customerId: createMaintenanceDto.customerId,
          technicianId: createMaintenanceDto.technicianId,
          problem: createMaintenanceDto.problem,
          status: createMaintenanceDto.status || 'OPEN',
          cost: createMaintenanceDto.cost || 0,
          items: createMaintenanceDto.items ? {
            create: createMaintenanceDto.items.map((i: any) => ({ productId: i.productId, quantity: i.quantity, price: i.price }))
          } : undefined
        },
        include: { customer: true, technician: true, items: true }
      });
    });
  }

  findAll() {
    return this.prisma.maintenance.findMany({ include: { customer: true, technician: true } });
  }

  findOne(id: string) {
    return this.prisma.maintenance.findUnique({ where: { id }, include: { customer: true, technician: true, items: { include: { product: true } } } });
  }

  update(id: string, updateMaintenanceDto: UpdateMaintenanceDto) {
    return this.prisma.maintenance.update({ where: { id }, data: updateMaintenanceDto as any });
  }

  remove(id: string) {
    return this.prisma.maintenance.delete({ where: { id } });
  }
}
