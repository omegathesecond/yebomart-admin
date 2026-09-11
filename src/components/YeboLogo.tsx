/**
 * The family mark: round Yebo-orange badge with a bold cream "Y", beside a
 * two-tone wordmark ("Yebo" orange, product suffix ink — cream on dark).
 * Pure markup, never an <img>, so it renders identically everywhere.
 *
 * Matches yebomart-landing/src/components/ui/YeboLogo.tsx and the app's copy.
 * Spec: ~/.claude/skills/yebo-logo.
 *
 * The admin carries an extra ADMIN chip: staff often have the shopkeeper app
 * open in another tab, and the two should never be confused at a glance.
 */
type Props = {
  suffix?: string;
  onDark?: boolean;
  size?: 'sm' | 'md';
  chip?: string;
  className?: string;
};

const SIZE = {
  sm: { badge: 'h-7 w-7 text-[13px]', wordmark: 'text-lg', gap: 'gap-2' },
  md: { badge: 'h-8 w-8 text-[15px]', wordmark: 'text-xl', gap: 'gap-2.5' },
};

export default function YeboLogo({
  suffix = 'Mart',
  onDark = false,
  size = 'md',
  chip,
  className = '',
}: Props) {
  const s = SIZE[size];
  return (
    <span className={`inline-flex items-center ${s.gap} ${className}`}>
      <span
        aria-hidden="true"
        className={`grid ${s.badge} shrink-0 place-items-center rounded-full bg-brand font-bold text-cream`}
      >
        Y
      </span>
      <span className={`${s.wordmark} font-semibold tracking-tight`}>
        <span className="text-brand">Yebo</span>
        <span className={onDark ? 'text-cream' : 'text-ink'}>{suffix}</span>
      </span>
      {chip && (
        <span
          className={`m rounded-sharp border px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.14em] ${
            onDark ? 'border-cream/30 text-mist' : 'border-line-strong text-mute'
          }`}
        >
          {chip}
        </span>
      )}
    </span>
  );
}
