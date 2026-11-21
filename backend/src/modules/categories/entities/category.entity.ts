import { ApiProperty } from '@nestjs/swagger';

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  icon: string;
}

export class CategoryEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty() slug: string;
  @ApiProperty({ description: 'Lucide icon name used by the frontend' })
  icon: string;

  static from(row: CategoryRow): CategoryEntity {
    const entity = new CategoryEntity();
    entity.id = row.id;
    entity.name = row.name;
    entity.slug = row.slug;
    entity.icon = row.icon;
    return entity;
  }
}
