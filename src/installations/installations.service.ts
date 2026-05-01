import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateInstallationDto } from './dto/create-installation.dto';
import { UpdateInstallationDto } from './dto/update-installation.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InstallationsService {
  constructor(private prisma: PrismaService) {}

  async create(createInstallationDto: any) {
    return this.prisma.$transaction(async (tx) => {
      // Deduct stock if items provided
      if (createInstallationDto.items && createInstallationDto.items.length > 0) {
        for (const item of createInstallationDto.items) {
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

      return tx.installation.create({
        data: {
          customerId: createInstallationDto.customerId,
          technicianId: createInstallationDto.technicianId,
          status: createInstallationDto.status || 'PENDING',
          notes: createInstallationDto.notes,
          items: createInstallationDto.items ? {
            create: createInstallationDto.items.map((i: any) => ({ productId: i.productId, quantity: i.quantity }))
          } : undefined
        },
        include: { customer: true, technician: true, items: true }
      });
    });
  }

  findAll() {
    return this.prisma.installation.findMany({ include: { customer: true, technician: true } });
  }

  findOne(id: string) {
    return this.prisma.installation.findUnique({ where: { id }, include: { customer: true, technician: true, items: { include: { product: true } } } });
  }

  update(id: string, updateInstallationDto: UpdateInstallationDto) {
    return this.prisma.installation.update({ where: { id }, data: updateInstallationDto as any });
  }

  remove(id: string) {
    return this.prisma.installation.delete({ where: { id } });
  }
}
