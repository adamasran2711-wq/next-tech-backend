import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getSettings() {
    let settings = await this.prisma.setting.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await this.prisma.setting.create({
        data: { id: 'default' }
      });
    }
    return settings;
  }

  async updateSettings(data: any) {
    return this.prisma.setting.upsert({
      where: { id: 'default' },
      update: data,
      create: { ...data, id: 'default' }
    });
  }
}
