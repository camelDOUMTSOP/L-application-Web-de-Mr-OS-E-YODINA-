import type { LucideIcon } from 'lucide-react';

type Tone = 'onDark' | 'navy' | 'sky' | 'gold' | 'crimson' | 'emerald';
const tones: Record<Tone, string> = {
  onDark: 'bg-white/10 text-gold',
  navy: 'bg-navy text-gold',
  sky: 'bg-sky-100 text-sky-700',
  gold: 'bg-gold-100 text-navy',
  crimson: 'bg-crimson-100 text-crimson',
  emerald: 'bg-emerald-100 text-emerald-700',
};

export function IconBadge({
  icon: Icon,
  tone = 'sky',
  className = '',
}: {
  icon: LucideIcon;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tones[tone]} ${className}`}
    >
      <Icon className="h-6 w-6" aria-hidden="true" />
    </span>
  );
}
