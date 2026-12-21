import type { ReactElement } from "react";
/**
 * Illustrations maison de l'accueil (SVG, aucune image externe).
 * Elles décorent sans porter d'information : aria-hidden partout.
 */

/** Logo de l'app : un portefeuille corail stylisé. */
export function BrandLogo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <rect x="4" y="6" width="26" height="12" rx="6" fill="#ff8a8a" />
      <rect x="2" y="12" width="36" height="24" rx="8" fill="#ff4d5e" />
      <rect x="24" y="19" width="14" height="10" rx="5" fill="#ff7b86" />
      <circle cx="30" cy="24" r="2" fill="#fff" />
    </svg>
  );
}

/** Portefeuille en volume avec pièces, pour la carte patrimoine. */
export function WalletArt({ size = 150 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" aria-hidden className="art">
      <defs>
        <linearGradient id="wb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8f8f" />
          <stop offset="1" stopColor="#f0444f" />
        </linearGradient>
        <linearGradient id="wf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6b72" />
          <stop offset="1" stopColor="#e23441" />
        </linearGradient>
      </defs>
      {/* traits d'éclat */}
      <g className="spark" stroke="#ff4d5e" strokeWidth="6" strokeLinecap="round">
        <path d="M112 14l2 16" />
        <path d="M138 22l-10 14" />
        <path d="M152 50l-16 4" />
      </g>
      {/* ombre */}
      <ellipse cx="70" cy="140" rx="52" ry="8" fill="#e23441" opacity=".12" />
      {/* dos du portefeuille */}
      <rect x="22" y="40" width="96" height="84" rx="20" fill="url(#wb)" transform="rotate(-12 70 82)" />
      {/* face avant */}
      <rect x="14" y="52" width="100" height="84" rx="20" fill="url(#wf)" transform="rotate(-8 64 94)" />
      {/* rabat */}
      <rect x="80" y="76" width="44" height="34" rx="14" fill="#ff7b86" transform="rotate(-8 102 93)" />
      <circle cx="100" cy="92" r="6" fill="#fff" />
      {/* reflet */}
      <path d="M30 66c10-6 30-10 46-10" stroke="#fff" strokeOpacity=".35" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Petit histogramme décoratif pour la carte du mois. */
export function BarsArt({ size = 130 }: { size?: number }) {
  const bars = [34, 52, 72, 92];
  return (
    <svg width={size} height={size} viewBox="0 0 130 130" aria-hidden className="art">
      <circle cx="80" cy="70" r="70" fill="#ff4d5e" opacity=".07" />
      {bars.map((h, i) => (
        <rect key={i} className="bar" style={{ animationDelay: `${0.3 + i * 0.08}s` }} x={22 + i * 24} y={110 - h} width="18" height={h} rx="5" fill="#ff4d5e" opacity={0.35 + i * 0.2} />
      ))}
      <rect x="16" y="114" width="104" height="4" rx="2" fill="#ff4d5e" opacity=".15" />
    </svg>
  );
}

/**
 * Repères des services de mobile money, redessinés d'après la maquette.
 * Utilisés quand le nom de la poche contient « Orange Money » ou « Wave ».
 */
export function OrangeMoneyMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <path d="M8 30 22 16M13 16h9v9" stroke="#111" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M32 12 20 24M29 26h-9v-9" stroke="#ff7900" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function WaveMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      {/* corps */}
      <ellipse cx="20" cy="22" rx="10" ry="13" fill="#111" />
      {/* ailes */}
      <path d="M10.5 20c-4 3-5 7-4 10 2-1 4-3 5-6z" fill="#111" />
      <path d="M29.5 20c4 3 5 7 4 10-2-1-4-3-5-6z" fill="#111" />
      {/* ventre */}
      <ellipse cx="20" cy="25" rx="6.2" ry="8.5" fill="#fff" />
      {/* yeux */}
      <circle cx="16.8" cy="15" r="2.6" fill="#fff" />
      <circle cx="23.2" cy="15" r="2.6" fill="#fff" />
      <circle cx="17.2" cy="15.3" r="1.2" fill="#111" />
      <circle cx="22.8" cy="15.3" r="1.2" fill="#111" />
      {/* bec et pattes */}
      <path d="M18 18.5h4l-2 2.6z" fill="#ffb200" />
      <ellipse cx="16" cy="35" rx="3" ry="1.4" fill="#ffb200" />
      <ellipse cx="24" cy="35" rx="3" ry="1.4" fill="#ffb200" />
    </svg>
  );
}

/** Repère d'une poche reconnue par son nom, sinon null (on affiche alors l'icône de son type). */
export function serviceMark(name: string): { mark: ReactElement; bg: string } | null {
  if (/orange\s*money/i.test(name)) return { mark: <OrangeMoneyMark size={34} />, bg: "#f4f4f4" };
  if (/\bwave\b/i.test(name)) return { mark: <WaveMark size={38} />, bg: "#bfe6ff" };
  return null;
}
