import { useState } from 'react';
import { PipMascot, type PipPose } from '../../../shared/brand/PipMascot';
import { cx } from '../../../shared/lib/cx';
import { Reveal, SectionIntro } from './Reveal';

const POSES: { pose: PipPose; name: string; when: string }[] = [
  { pose: 'default', name: 'Hello', when: 'Greets you on the home screen.' },
  { pose: 'discovering', name: 'Discovering', when: 'Shows up while you look for shops nearby.' },
  { pose: 'searching', name: 'Searching', when: 'Keeps looking when a search comes back empty.' },
  { pose: 'thinking', name: 'Thinking', when: 'Offers tips when there is a decision to make.' },
  { pose: 'waiting', name: 'Waiting', when: 'Sits with you while the owner reviews a request.' },
  { pose: 'success', name: 'Success', when: 'Celebrates a confirmed agreement or a finished rental.' },
  { pose: 'error', name: 'Oops', when: 'Reassures you when something needs another try.' },
  { pose: 'sleepy', name: 'Sleepy', when: 'Naps when there is nothing to do yet.' },
];

/** An interactive pose gallery for the mascot (design.md section 8). */
export function MeetPip() {
  const [index, setIndex] = useState(0);
  const current = POSES[index]!;

  return (
    <section id="pip" className="relative scroll-mt-24 overflow-hidden py-20 md:py-28" aria-labelledby="pip-title">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-[var(--page-gutter)] lg:grid-cols-2">
        <div>
          <SectionIntro
            center={false}
            eyebrow="Meet Pip"
            title={<span id="pip-title">A curious little fox who knows the neighbourhood.</span>}
            text="Pip guides you through Renta with small, friendly reactions. Pick a mood to see where Pip appears."
          />
          <Reveal delay={100} className="mt-8 flex flex-wrap gap-2" as="div">
            <div role="radiogroup" aria-label="Pip's mood" className="contents">
              {POSES.map((p, i) => (
                <button
                  key={p.pose}
                  type="button"
                  role="radio"
                  aria-checked={i === index}
                  onClick={() => setIndex(i)}
                  className={cx(
                    'min-h-11 rounded-full px-4 text-label font-semibold transition-all duration-200',
                    i === index ? 'clay-button' : 'border border-line bg-white text-ink-soft hover:-translate-y-0.5 hover:text-ink',
                  )}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </Reveal>
          <p className="mt-6 min-h-12 text-body-lg text-ink" aria-live="polite">
            <span className="font-semibold">{current.name}:</span> {current.when}
          </p>
        </div>

        <Reveal delay={150} className="relative mx-auto w-full max-w-md">
          <div className="absolute inset-x-[10%] bottom-[6%] h-[18%] rounded-[50%] bg-ink/10 blur-2xl" aria-hidden />
          <div className="clay-panel relative aspect-square rounded-[48px] bg-warm p-10">
            <div className="absolute inset-6 rounded-[36px] border-2 border-dashed border-white/80" aria-hidden />
            <PipMascot key={current.pose} pose={current.pose} label={`Pip, ${current.name.toLowerCase()} pose`} className="relative size-full object-contain animate-pop" />
          </div>
          <div className="glass-panel absolute -bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-3 py-2">
            {POSES.map((p, i) => (
              <span key={p.pose} className={cx('h-1.5 rounded-full transition-all duration-300', i === index ? 'w-6 bg-primary' : 'w-1.5 bg-ink/20')} aria-hidden />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
