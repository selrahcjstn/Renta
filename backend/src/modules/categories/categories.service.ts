import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CategoryEntity } from './entities/category.entity.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Active categories in display order, then by name. */
  async listActive(): Promise<CategoryEntity[]> {
    const rows = await this.prisma.db.orm.public.Category.where({
      isActive: true,
    })
      .orderBy([(c) => c.sortOrder.asc(), (c) => c.name.asc()])
      .all();
    return rows.map((row) => CategoryEntity.from(row));
  }
}
