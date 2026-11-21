import 'dotenv/config';
import { db } from '../src/prisma/db.js';

/** Starter categories. `icon` is a Lucide icon name. */
const CATEGORIES = [
  { name: 'Cameras', slug: 'cameras', icon: 'camera' },
  { name: 'Electronics', slug: 'electronics', icon: 'laptop' },
  { name: 'Tools', slug: 'tools', icon: 'wrench' },
  { name: 'Outdoor & Camping', slug: 'outdoor', icon: 'tent' },
  { name: 'Party & Events', slug: 'events', icon: 'party-popper' },
  { name: 'Vehicles', slug: 'vehicles', icon: 'car' },
  { name: 'Sports', slug: 'sports', icon: 'bike' },
  { name: 'Clothing', slug: 'clothing', icon: 'shirt' },
];

const categories = db.orm.public.Category;
for (const [index, category] of CATEGORIES.entries()) {
  if (await categories.where({ slug: category.slug }).first()) {
    console.log(`Category ${category.slug} already exists, skipped`);
    continue;
  }
  await categories.create({ ...category, sortOrder: index });
  console.log(`Created category ${category.slug}`);
}

await db.close();
