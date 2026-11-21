import { useId, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../lib/cx';

/** Poses from docs/design.md section 8.3. */
export type PipPose =
  | 'default'
  | 'discovering'
  | 'searching'
  | 'thinking'
  | 'excited'
  | 'success'
  | 'waiting'
  | 'error'
  | 'empty'
  | 'sleepy';

type Eyes = 'open' | 'happy' | 'closed' | 'up';
type Mouth = 'grin' | 'smile' | 'small' | 'worried';
type Arms =
  | 'wave'
  | 'down'
  | 'raise-right'
  | 'chin'
  | 'both-up'
  | 'hold';
type Prop = 'pin' | 'magnifier' | 'check' | 'clock' | 'sweat' | 'box' | 'zzz';

interface PoseSpec {
  eyes: Eyes;
  mouth: Mouth;
  arms: Arms;
  props: Prop[];
  brows: 'soft' | 'raised' | 'worried';
}

const POSES: Record<PipPose, PoseSpec> = {
  default: { eyes: 'open', mouth: 'grin', arms: 'wave', props: [], brows: 'soft' },
  discovering: { eyes: 'open', mouth: 'smile', arms: 'raise-right', props: ['pin'], brows: 'raised' },
  searching: { eyes: 'open', mouth: 'small', arms: 'raise-right', props: ['magnifier'], brows: 'raised' },
  thinking: { eyes: 'up', mouth: 'small', arms: 'chin', props: [], brows: 'raised' },
  excited: { eyes: 'happy', mouth: 'grin', arms: 'both-up', props: [], brows: 'soft' },
  success: { eyes: 'happy', mouth: 'grin', arms: 'both-up', props: ['check'], brows: 'soft' },
  waiting: { eyes: 'open', mouth: 'smile', arms: 'hold', props: ['clock'], brows: 'soft' },
  error: { eyes: 'open', mouth: 'worried', arms: 'down', props: ['sweat'], brows: 'worried' },
  empty: { eyes: 'open', mouth: 'small', arms: 'hold', props: ['box'], brows: 'raised' },
  sleepy: { eyes: 'closed', mouth: 'small', arms: 'down', props: ['zzz'], brows: 'soft' },
};

interface PipMascotProps {
  pose?: PipPose;
  /** `avatar` crops to Pip's head for small, square spots such as the home greeting. */
  variant?: 'full' | 'avatar';
  /** Gentle float, blink, tail sway and wave. Reduced-motion settings stop them (index.css). */
  animated?: boolean;
  /** Describe Pip only when the drawing carries meaning; otherwise it is hidden as decoration. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const stop = (offset: string, color: string, opacity = 1) => (
  <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
);

/**
 * Pip the Fox, Renta's guide. A layered SVG with soft radial shading for a clay-like finish.
 * Decorative and supportive: never the only way a status or instruction is communicated.
 */
export function PipMascot({
  pose = 'default',
  variant = 'full',
  animated = true,
  label,
  className,
  style,
}: PipMascotProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `pip-${uid}-${name}`;
  const ref = (name: string) => `url(#${id(name)})`;
  const spec = POSES[pose];
  const fur = ref('fur');
  const furSoft = ref('fur-soft');
  const cream = ref('cream');

  const a11y = label
    ? { role: 'img' as const, 'aria-label': label }
    : { 'aria-hidden': true as const };

  return (
    <svg
      viewBox={variant === 'avatar' ? '34 4 172 172' : '0 0 240 262'}
      className={cx(animated && variant === 'full' && 'animate-float', className)}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      {...a11y}
    >
      <defs>
        <radialGradient id={id('fur')} cx="36%" cy="28%" r="78%">
          {stop('0', 'var(--color-pip-fur-light)')}
          {stop('0.55', 'var(--color-pip-fur)')}
          {stop('1', 'var(--color-pip-fur-dark)')}
        </radialGradient>
        <radialGradient id={id('fur-soft')} cx="40%" cy="30%" r="80%">
          {stop('0', 'var(--color-pip-fur-light)')}
          {stop('1', 'var(--color-pip-fur)')}
        </radialGradient>
        <radialGradient id={id('cream')} cx="45%" cy="30%" r="75%">
          {stop('0', '#ffffff')}
          {stop('0.5', 'var(--color-pip-cream)')}
          {stop('1', 'var(--color-pip-cream-shade)')}
        </radialGradient>
        <radialGradient id={id('ear')} cx="50%" cy="65%" r="70%">
          {stop('0', 'var(--color-pip-inner-ear)')}
          {stop('1', 'var(--color-peach)')}
        </radialGradient>
        <linearGradient id={id('scarf')} x1="0" y1="0" x2="1" y2="1">
          {stop('0', '#f45b61')}
          {stop('1', 'var(--color-primary-dark)')}
        </linearGradient>
        <radialGradient id={id('eye')} cx="45%" cy="40%" r="60%">
          {stop('0', '#7a4a2c')}
          {stop('0.6', 'var(--color-pip-eye)')}
          {stop('1', '#1e120b')}
        </radialGradient>
        <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={id('shadow')} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {variant === 'full' && (
        <ellipse
          cx="120"
          cy="250"
          rx="62"
          ry="8"
          fill="#7a3b26"
          opacity="0.16"
          filter={ref('shadow')}
        />
      )}

      {/* Tail */}
      <g className={cx(animated && 'pip-tail')}>
        <path
          d="M148 224 C186 230 224 208 222 160 C221 138 208 120 194 116 C201 140 193 168 168 187 C158 195 150 201 145 208 Z"
          fill={fur}
        />
        <path
          d="M194 116 C211 120 224 138 222 160 C213 150 201 142 189 140 C194 131 195 124 194 116 Z"
          fill={cream}
        />
      </g>

      {/* Feet and body */}
      <ellipse cx="99" cy="240" rx="17" ry="9.5" fill={furSoft} />
      <ellipse cx="141" cy="240" rx="17" ry="9.5" fill={furSoft} />
      <path
        d="M120 130 C91 130 73 157 73 192 C73 223 93 242 120 242 C147 242 167 223 167 192 C167 157 149 130 120 130 Z"
        fill={fur}
      />
      <ellipse cx="120" cy="198" rx="27" ry="33" fill={cream} />

      {/* Ears */}
      <path d="M62 72 C51 45 53 18 66 7 C83 15 99 34 105 53 Z" fill={fur} />
      <path d="M178 72 C189 45 187 18 174 7 C157 15 141 34 135 53 Z" fill={fur} />
      <path d="M69 61 C63 43 65 27 70 18 C80 26 90 38 94 50 Z" fill={ref('ear')} />
      <path d="M171 61 C177 43 175 27 170 18 C160 26 150 38 146 50 Z" fill={ref('ear')} />

      {/* Head, cheek fluff and forehead tuft */}
      <path
        d="M120 40 C161 40 189 64 191 100 C192 117 185 127 196 134 C181 141 171 146 155 150 C143 154 132 157 120 157 C108 157 97 154 85 150 C69 146 59 141 44 134 C55 127 48 117 49 100 C51 64 79 40 120 40 Z"
        fill={fur}
      />
      <path d="M106 45 C109 31 117 23 126 20 C123 29 127 35 135 42 C125 39 114 40 106 45 Z" fill={fur} />
      <path
        d="M120 98 C134 98 142 107 150 113 C166 121 178 128 187 134 C171 143 151 152 120 154 C89 152 69 143 53 134 C62 128 74 121 90 113 C98 107 106 98 120 98 Z"
        fill={cream}
      />
      {/* Clay highlight */}
      <ellipse cx="96" cy="62" rx="26" ry="11" fill="#ffffff" opacity="0.35" filter={ref('soft')} />

      {/* Cheeks */}
      <ellipse cx="78" cy="125" rx="9" ry="5" fill="var(--color-pip-blush)" opacity="0.55" />
      <ellipse cx="162" cy="125" rx="9" ry="5" fill="var(--color-pip-blush)" opacity="0.55" />

      <Brows kind={spec.brows} />
      <g className={cx(animated && spec.eyes !== 'closed' && spec.eyes !== 'happy' && 'pip-blink')}>
        <EyesShape kind={spec.eyes} fill={ref('eye')} />
      </g>

      {/* Nose */}
      <path
        d="M112 117 C112 113 128 113 128 117 C128 121 123 126 120 126 C117 126 112 121 112 117 Z"
        fill="var(--color-pip-eye)"
      />
      <ellipse cx="117" cy="116.5" rx="3" ry="1.5" fill="#ffffff" opacity="0.55" />
      <MouthShape kind={spec.mouth} />

      {/* Scarf with the Renta mark */}
      <path
        d="M77 145 C100 158 140 158 163 145 C168 151 168 160 161 165 C139 175 101 175 79 165 C72 160 72 151 77 145 Z"
        fill={ref('scarf')}
      />
      <path
        d="M97 165 C111 171 129 171 143 165 L124 201 C122 205 118 205 116 201 Z"
        fill={ref('scarf')}
      />
      <path d="M84 150 C104 159 136 159 156 150" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="120" cy="178" r="8.5" fill="#ffffff" opacity="0.95" />
      <path
        d="M116.6 182.6 V173.4 H120.8 C122.9 173.4 124.2 174.6 124.2 176.4 C124.2 177.8 123.4 178.8 122.2 179.2 L124.6 182.6 H122.3 L120.2 179.5 H118.8 V182.6 Z M118.8 177.7 H120.6 C121.5 177.7 122 177.2 122 176.5 C122 175.8 121.5 175.3 120.6 175.3 H118.8 Z"
        fill="var(--color-primary)"
      />

      {variant === 'full' && (
        <ArmsShape kind={spec.arms} fur={fur} furSoft={furSoft} animated={animated} />
      )}
      {spec.props.map((prop) => (
        <PropShape key={prop} kind={prop} variant={variant} />
      ))}
    </svg>
  );
}

function Brows({ kind }: { kind: PoseSpec['brows'] }) {
  const d = {
    soft: ['M84 78 C89 74 97 74 102 77', 'M138 77 C143 74 151 74 156 78'],
    raised: ['M83 74 C89 68 97 68 102 72', 'M138 72 C143 68 151 68 157 74'],
    worried: ['M84 74 C90 76 96 76 102 80', 'M138 80 C144 76 150 76 156 74'],
  }[kind];
  return (
    <g stroke="var(--color-pip-fur-dark)" strokeWidth="3.2" strokeLinecap="round" fill="none">
      <path d={d[0]} />
      <path d={d[1]} />
    </g>
  );
}

function EyesShape({ kind, fill }: { kind: Eyes; fill: string }) {
  if (kind === 'happy' || kind === 'closed') {
    const d =
      kind === 'happy'
        ? ['M84 100 C88 90 100 90 104 100', 'M136 100 C140 90 152 90 156 100']
        : ['M84 96 C88 104 100 104 104 96', 'M136 96 C140 104 152 104 156 96'];
    return (
      <g stroke="var(--color-pip-eye)" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d={d[0]} />
        <path d={d[1]} />
      </g>
    );
  }
  const lift = kind === 'up' ? -3 : 0;
  return (
    <g>
      {[94, 146].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={98} rx="12.5" ry="14.5" fill="#ffffff" opacity="0.9" />
          <ellipse cx={cx} cy={99 + lift} rx="11" ry="13" fill={fill} />
          <circle cx={cx + 4} cy={93 + lift} r="4.2" fill="#ffffff" />
          <circle cx={cx - 4} cy={104 + lift} r="1.8" fill="#ffffff" opacity="0.85" />
        </g>
      ))}
    </g>
  );
}

function MouthShape({ kind }: { kind: Mouth }) {
  switch (kind) {
    case 'grin':
      return (
        <g>
          <path
            d="M108 130 C110 143 130 143 132 130 C125 133 115 133 108 130 Z"
            fill="#8e2f2f"
          />
          <path d="M113 136 C116 133 124 133 127 136 C124 141 116 141 113 136 Z" fill="#ff8f8f" />
          <path d="M112 131 L114 135 L116 132" fill="#ffffff" />
          <path d="M128 131 L126 135 L124 132" fill="#ffffff" />
        </g>
      );
    case 'smile':
      return (
        <path
          d="M110 130 C114 137 118 137 120 131 C122 137 126 137 130 130"
          stroke="var(--color-pip-eye)"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      );
    case 'small':
      return <ellipse cx="120" cy="134" rx="4" ry="3.5" fill="#8e2f2f" />;
    case 'worried':
      return (
        <path
          d="M111 137 C115 131 125 131 129 137"
          stroke="var(--color-pip-eye)"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      );
  }
}

const LEFT_DOWN =
  'M90 168 C77 171 69 191 71 207 C72 216 85 216 86 207 C87 195 92 185 95 177 Z';
const RIGHT_DOWN =
  'M150 168 C163 171 171 191 169 207 C168 216 155 216 154 207 C153 195 148 185 145 177 Z';
const LEFT_UP =
  'M90 172 C77 161 61 142 55 124 C51 113 62 107 68 115 C76 130 88 147 98 161 Z';
const RIGHT_UP =
  'M150 172 C163 161 179 142 185 124 C189 113 178 107 172 115 C164 130 152 147 142 161 Z';

function ArmsShape({
  kind,
  fur,
  furSoft,
  animated,
}: {
  kind: Arms;
  fur: string;
  furSoft: string;
  animated: boolean;
}) {
  const paw = (cx: number, cy: number) => <circle cx={cx} cy={cy} r="10.5" fill={furSoft} />;
  switch (kind) {
    case 'wave':
      return (
        <g>
          <g className={cx(animated && 'pip-wave')}>
            <path d={LEFT_UP} fill={fur} />
            {paw(60, 115)}
            <path d="M55 109 C54 105 57 103 59 106 M61 106 C61 102 64 101 65 104" stroke="var(--color-pip-fur-dark)" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.6" />
          </g>
          <path d={RIGHT_DOWN} fill={fur} />
        </g>
      );
    case 'down':
      return (
        <g>
          <path d={LEFT_DOWN} fill={fur} />
          <path d={RIGHT_DOWN} fill={fur} />
        </g>
      );
    case 'raise-right':
      return (
        <g>
          <path d={LEFT_DOWN} fill={fur} />
          <path d={RIGHT_UP} fill={fur} />
          {paw(180, 115)}
        </g>
      );
    case 'chin':
      return (
        <g>
          <path d={LEFT_DOWN} fill={fur} />
          <path
            d="M151 170 C163 160 158 146 146 142 C137 139 131 147 137 152 C143 157 145 163 141 172 Z"
            fill={fur}
          />
          {paw(140, 145)}
        </g>
      );
    case 'both-up':
      return (
        <g>
          <path d={LEFT_UP} fill={fur} />
          <path d={RIGHT_UP} fill={fur} />
          {paw(60, 115)}
          {paw(180, 115)}
        </g>
      );
    case 'hold':
      return (
        <g>
          <path d="M90 168 C78 174 78 196 92 206 C98 210 104 204 100 198 C94 190 94 182 97 176 Z" fill={fur} />
          <path d="M150 168 C162 174 162 196 148 206 C142 210 136 204 140 198 C146 190 146 182 143 176 Z" fill={fur} />
        </g>
      );
  }
}

function PropShape({ kind, variant }: { kind: Prop; variant: 'full' | 'avatar' }) {
  if (variant === 'avatar' && kind !== 'zzz' && kind !== 'sweat') return null;
  const items: Record<Prop, ReactNode> = {
    pin: (
      <g>
        <path
          d="M182 64 C171 64 163 72 163 82 C163 96 182 112 182 112 C182 112 201 96 201 82 C201 72 193 64 182 64 Z"
          fill="var(--color-primary)"
        />
        <path d="M172 72 C175 68 180 67 184 68" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <circle cx="182" cy="82" r="6.5" fill="#ffffff" />
      </g>
    ),
    magnifier: (
      <g>
        <path d="M184 112 L196 96" stroke="#8a5a3c" strokeWidth="6" strokeLinecap="round" />
        <circle cx="203" cy="85" r="15" fill="var(--color-lavender-light)" fillOpacity="0.7" stroke="var(--color-ink)" strokeWidth="4.5" />
        <path d="M195 79 C197 75 201 73 205 74" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
    ),
    check: (
      <g>
        <circle cx="200" cy="44" r="17" fill="var(--color-success)" />
        <circle cx="200" cy="44" r="17" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2" />
        <path d="M192 44 L198 50 L209 38" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    ),
    clock: (
      <g>
        <circle cx="120" cy="200" r="22" fill="#ffffff" stroke="var(--color-lavender)" strokeWidth="5" />
        <path d="M120 188 V200 L128 206" stroke="var(--color-ink)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="120" cy="200" r="2.4" fill="var(--color-primary)" />
      </g>
    ),
    sweat: (
      <path
        d="M184 70 C184 70 176 80 176 85 C176 89.4 179.6 93 184 93 C188.4 93 192 89.4 192 85 C192 80 184 70 184 70 Z"
        fill="#a9c8ff"
        opacity="0.9"
      />
    ),
    box: (
      <g>
        <path d="M84 196 L120 208 L156 196 L156 236 L120 248 L84 236 Z" fill="#f2c9a0" />
        <path d="M120 208 L120 248 L156 236 L156 196 Z" fill="#e3b083" />
        <path d="M84 196 L120 184 L156 196 L120 208 Z" fill="#c98f62" />
        <path d="M84 196 L70 182 L106 172 L120 184 Z" fill="#f6d5b3" />
        <path d="M156 196 L170 182 L134 172 L120 184 Z" fill="#eec39c" />
      </g>
    ),
    zzz: (
      <g fill="var(--color-lavender)" fontFamily="Inter Variable, Inter, sans-serif" fontWeight="800">
        <text x="168" y="44" fontSize="20">Z</text>
        <text x="186" y="28" fontSize="14">z</text>
        <text x="198" y="16" fontSize="10">z</text>
      </g>
    ),
  };
  return items[kind];
}
