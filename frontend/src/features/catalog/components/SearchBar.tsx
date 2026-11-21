import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { cx } from '../../../shared/lib/cx';

interface SearchBarProps {
  defaultValue?: string;
  onSearch: (text: string) => void;
  onFilters?: () => void;
  /** Glass only when floating over a map or hero; solid otherwise (design.md 10.4). */
  floating?: boolean;
  autoFocus?: boolean;
  className?: string;
}

export function SearchBar({
  defaultValue = '',
  onSearch,
  onFilters,
  floating = false,
  autoFocus,
  className,
}: SearchBarProps) {
  const [text, setText] = useState(defaultValue);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(text.trim());
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className={cx(
        'flex h-14 items-center gap-1 rounded-full pl-5 pr-1.5 transition-shadow focus-within:shadow-[0_0_0_4px_rgba(233,67,75,0.14)]',
        floating ? 'glass-panel' : 'border border-line bg-surface shadow-card',
        className,
      )}
    >
      <Search className="size-5 shrink-0 text-ink-muted" aria-hidden />
      <label className="sr-only" htmlFor="search-input">
        Search items or shops
      </label>
      <input
        id="search-input"
        type="search"
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search items or shops"
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-body-lg text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            setText('');
            onSearch('');
          }}
          aria-label="Clear search"
          className="grid size-11 place-items-center rounded-full text-ink-muted hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
      {onFilters && (
        <button
          type="button"
          onClick={onFilters}
          aria-label="Filters"
          className="grid size-11 place-items-center rounded-full bg-primary-tint text-primary-dark transition-colors hover:bg-primary hover:text-white"
        >
          <SlidersHorizontal className="size-5" aria-hidden />
        </button>
      )}
    </form>
  );
}
