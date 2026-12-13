import { useDict } from '../../i18n';

/**
 * LOGO PROVISOIRE — composition typographique uniquement (aucun symbole inventé).
 * Le logo officiel n'a pas encore été fourni : ce composant doit être remplacé par le fichier
 * officiel (SVG) dès qu'il est disponible, ainsi que `public/favicon.svg`.
 */
interface LogoProps {
  /** `light` = texte clair (fonds sombres) ; `dark` = texte marine (fonds clairs). */
  variant?: 'light' | 'dark';
  /** Affiche la mention « Communauté internationale de développement et d'opportunités ». */
  showMention?: boolean;
  className?: string;
}

export function Logo({ variant = 'dark', showMention = false, className = '' }: LogoProps) {
  const d = useDict();
  const dark = variant === 'dark';
  return (
    <span className={`inline-flex flex-col leading-none ${className}`}>
      <span
        className={`font-display text-[1.65rem] font-bold tracking-[0.14em] ${dark ? 'text-navy' : 'text-white'}`}
      >
        YODINA
      </span>
      {showMention ? (
        <span
          className={`mt-2 max-w-[17rem] text-[0.62rem] font-semibold uppercase leading-snug tracking-[0.12em] ${dark ? 'text-ink-soft' : 'text-white/75'}`}
        >
          {d.common.logoMention}
        </span>
      ) : null}
    </span>
  );
}
