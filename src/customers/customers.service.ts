import { Injectable } from '@nestjs/common';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  create(createCustomerDto: CreateCustomerDto) {
    return this.prisma.customer.create({ data: createCustomerDto as any });
  }

  findAll() {
    return this.prisma.customer.findMany({ include: { _count: { select: { invoices: true, installations: true, maintenance: true } } } });
  }

  findOne(id: string) {
    return this.prisma.customer.findUnique({ where: { id }, include: { invoices: true, installations: true, maintenance: true } });
  }

  update(id: string, updateCustomerDto: UpdateCustomerDto) {
    return this.prisma.customer.update({ where: { id }, data: updateCustomerDto as any });
  }

  remove(id: string) {
    return this.prisma.customer.delete({ where: { id } });
  }
}
