import { useEffect } from 'react';

let polyfillStarted = false;

/** Charge (côté client uniquement) la police de drapeaux pour Windows/Chromium. Police auto-hébergée. */
export function useFlagPolyfill() {
  useEffect(() => {
    if (polyfillStarted) return;
    polyfillStarted = true;
    void Promise.all([
      import('country-flag-emoji-polyfill'),
      import('country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url'),
    ])
      .then(([mod, font]) => {
        mod.polyfillCountryFlagEmojis('Twemoji Country Flags', font.default);
      })
      .catch(() => {
        polyfillStarted = false;
      });
  }, []);
}

/** Emoji drapeau d'un code pays ISO (rien d'accessible à lire : le nom du pays est toujours à côté). */
export function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function Flag({ code, className = '' }: { code: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 leading-none ${className}`}
      style={{
        fontFamily:
          '"Twemoji Country Flags", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif',
      }}
    >
      {flagEmoji(code)}
    </span>
  );
}
