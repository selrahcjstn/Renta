import { useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import type { Category } from '../../../shared/types';

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>('/categories');
  if (!Array.isArray(data)) throw new Error('Unexpected categories response');
  return data;
}

/** GET /api/categories — public, so it works before sign-in. */
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 10 * 60_000,
  });
}
