import { useDict } from '../../i18n';

/**
 * Logo YODINA (proposition n°3, choisie). Fichiers générés par `design/logos/process.py`
 * à partir des originaux JPEG : les variantes (emblème seul, nom seul, favicon) sont des
 * découpes du visuel fourni, rien n'est redessiné. À remplacer par les fichiers vectoriels
 * (SVG) officiels dès qu'un graphiste les fournit.
 * Le logo est marine sur fond transparent : sur fond sombre, il est posé dans un badge blanc.
 */
interface LogoProps {
  /** `dark` = sur fond clair ; `light` = sur fond sombre (badge blanc). */
  variant?: 'light' | 'dark';
  /** Affiche la mention « Communauté internationale de développement et d'opportunités ». */
  showMention?: boolean;
  className?: string;
}

const ALT = 'YODINA — Your Dream In Action';

export function Logo({ variant = 'dark', showMention = false, className = '' }: LogoProps) {
  const d = useDict();
  if (variant === 'light') {
    return (
      <span className={`inline-flex flex-col items-start ${className}`}>
        <span className="inline-block rounded-xl bg-white p-3">
          <img src="/brand/full.webp" alt={ALT} width={160} height={142} className="h-auto w-40" />
        </span>
        {showMention ? (
          <span className="mt-3 max-w-[17rem] text-[0.62rem] font-semibold uppercase leading-snug tracking-[0.12em] text-white/75">
            {d.common.logoMention}
          </span>
        ) : null}
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img src="/brand/icon.png" alt="" width={44} height={40} className="h-10 w-auto" />
      <img src="/brand/wordmark.png" alt={ALT} width={132} height={22} className="h-[1.4rem] w-auto" />
    </span>
  );
}
