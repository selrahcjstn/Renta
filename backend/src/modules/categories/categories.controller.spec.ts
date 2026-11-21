import type { CategoriesService } from './categories.service.js';
import { CategoriesController } from './categories.controller.js';
import { CategoryEntity } from './entities/category.entity.js';

describe('CategoriesController', () => {
  it('returns the active categories from the service', async () => {
    const camera = CategoryEntity.from({
      id: '6f1c2c1e-0000-4000-8000-000000000001',
      name: 'Cameras',
      slug: 'cameras',
      icon: 'camera',
    });
    const service = { listActive: vi.fn(async () => [camera]) };
    const controller = new CategoriesController(
      service as unknown as CategoriesService,
    );

    await expect(controller.list()).resolves.toEqual([camera]);
    expect(service.listActive).toHaveBeenCalledOnce();
  });

  it('exposes only public fields on a category', () => {
    const entity = CategoryEntity.from({
      id: 'id',
      name: 'Tools',
      slug: 'tools',
      icon: 'wrench',
      isActive: true,
      sortOrder: 3,
    } as never);
    expect(Object.keys(entity).sort()).toEqual(['icon', 'id', 'name', 'slug']);
  });
});
