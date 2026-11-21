import { LayoutGrid } from 'lucide-react';
import { Chip } from '../../../shared/ui/Chip';
import { CategoryIcon } from '../../../shared/ui/CategoryIcon';
import { Skeleton } from '../../../shared/ui/States';
import { useCategories } from '../api/categories';

interface CategoryChipsProps {
  selected: string | null;
  onSelect: (slug: string | null) => void;
}

/** Category shortcuts from GET /api/categories, with loading and error states. */
export function CategoryChips({ selected, onSelect }: CategoryChipsProps) {
  const { data, isPending, isError, refetch } = useCategories();

  if (isPending) {
    return (
      <div className="flex gap-2 overflow-hidden" aria-busy="true" aria-label="Loading categories">
        {['w-20', 'w-28', 'w-24', 'w-32', 'w-24 max-sm:hidden'].map((w, i) => (
          <Skeleton key={i} className={`h-11 shrink-0 rounded-full ${w}`} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="flex min-h-11 flex-wrap items-center gap-3 rounded-md border border-dashed border-line bg-surface px-4 py-2 text-body text-ink-soft">
        Couldn't load categories.
        <button type="button" onClick={() => void refetch()} className="min-h-11 font-semibold text-primary-dark underline-offset-2 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="scrollbar-none -mx-[var(--page-gutter)] flex gap-2 overflow-x-auto px-[var(--page-gutter)] pb-1" role="group" aria-label="Categories">
      <Chip selected={selected === null} onClick={() => onSelect(null)} icon={<LayoutGrid className="size-4" aria-hidden />}>
        All
      </Chip>
      {data.map((category) => (
        <Chip
          key={category.id}
          selected={selected === category.slug}
          onClick={() => onSelect(selected === category.slug ? null : category.slug)}
          icon={<CategoryIcon name={category.icon} className="size-4" />}
        >
          {category.name}
        </Chip>
      ))}
    </div>
  );
}
