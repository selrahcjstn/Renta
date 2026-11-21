import type { CSSProperties, ElementType, ReactNode } from 'react';
import { cx } from '../../../shared/lib/cx';
import { useReveal } from '../hooks';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger siblings by giving each a later delay. */
  delay?: number;
  as?: ElementType;
}

/** Fades its content up when it first scrolls into view. Content is always in the DOM. */
export function Reveal({ children, className, delay = 0, as: Tag = 'div' }: RevealProps) {
  const ref = useReveal<HTMLElement>();
  return (
    <Tag ref={ref} className={cx('reveal', className)} style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

export function SectionIntro({
  eyebrow,
  title,
  text,
  center = true,
}: {
  eyebrow: string;
  title: ReactNode;
  text?: string;
  center?: boolean;
}) {
  return (
    <Reveal className={cx('max-w-2xl', center && 'mx-auto text-center')}>
      <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-caption font-semibold uppercase tracking-[0.14em] text-primary-dark ring-1 ring-white">
        <span className="size-1.5 rounded-full bg-primary" aria-hidden />
        {eyebrow}
      </p>
      <h2 className="mt-4 text-h1 font-bold tracking-tight text-ink md:text-[2.75rem] md:leading-[1.08]">{title}</h2>
      {text && <p className="mt-4 text-body-lg text-ink-soft md:text-[1.0625rem]">{text}</p>}
    </Reveal>
  );
}
