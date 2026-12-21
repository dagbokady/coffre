import type { ReactNode } from "react";

/**
 * Jeu d'icônes de Coffre.
 *
 * - Icônes multicolores (catégories, coffres, poches, illustrations) : leurs
 *   couleurs sont fixes et pensées pour le fond sombre de l'app.
 * - Icônes d'interface (`ui-*`) : au trait, elles prennent la couleur du texte
 *   (currentColor), pour la navigation et les boutons.
 *
 * Les catégories et les coffres stockent la clé de l'icône (ex. "food").
 */

const C = {
  gold: "#F5B841",
  goldLight: "#FFD77A",
  orange: "#FF8A3D",
  red: "#F2555A",
  pink: "#F06BB0",
  purple: "#9B7BEF",
  purpleDark: "#7A5BD6",
  blue: "#4F8CFF",
  blueDark: "#3466D6",
  sky: "#7CC8F5",
  green: "#3ECF8E",
  greenDark: "#25A86E",
  teal: "#2BB3A3",
  brown: "#C9925B",
  brownDark: "#A06D3C",
  cream: "#FFE9C2",
  white: "#F4F6FA",
  silver: "#C8CDD6",
  gray: "#8B93A1",
  dark: "#2A303B",
};

const ICONS: Record<string, ReactNode> = {
  // ------------------------------------------------------------ catégories
  food: (
    <>
      <path d="M9 6.5c-.7-.9.7-1.8 0-2.7M12.5 6.5c-.7-.9.7-1.8 0-2.7M16 6.5c-.7-.9.7-1.8 0-2.7" stroke={C.gray} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <path d="M5.5 10.5a3.4 3.4 0 0 1 6.8 0Z" fill={C.green} />
      <path d="M10.8 10.5a3.6 3.6 0 0 1 7.2 0Z" fill={C.gold} />
      <path d="M3 11.5h18c0 4.4-4 8-9 8s-9-3.6-9-8Z" fill={C.orange} />
      <rect x="2" y="10" width="20" height="2.2" rx="1.1" fill={C.red} />
      <rect x="8.5" y="19" width="7" height="1.8" rx=".9" fill={C.brownDark} />
    </>
  ),
  taxi: (
    <>
      <path d="M3 16v-3.2c0-.8.4-1.5 1-1.9l1.6-3.4A2.5 2.5 0 0 1 7.9 6h8.2a2.5 2.5 0 0 1 2.3 1.5l1.6 3.4c.6.4 1 1.1 1 1.9V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" fill={C.orange} />
      <rect x="9.5" y="3.6" width="5" height="2.2" rx=".6" fill={C.gold} />
      <path d="M7.4 8.2 6.5 11h11l-.9-2.8a1 1 0 0 0-1-.7H8.4a1 1 0 0 0-1 .7Z" fill={C.sky} />
      <circle cx="5.8" cy="13.6" r="1" fill={C.cream} />
      <circle cx="18.2" cy="13.6" r="1" fill={C.cream} />
      <circle cx="7.5" cy="17.2" r="2.2" fill={C.dark} />
      <circle cx="16.5" cy="17.2" r="2.2" fill={C.dark} />
      <circle cx="7.5" cy="17.2" r=".9" fill={C.silver} />
      <circle cx="16.5" cy="17.2" r=".9" fill={C.silver} />
    </>
  ),
  car: (
    <>
      <path d="M3 16v-3.2c0-.8.4-1.5 1-1.9l1.6-3.4A2.5 2.5 0 0 1 7.9 6h8.2a2.5 2.5 0 0 1 2.3 1.5l1.6 3.4c.6.4 1 1.1 1 1.9V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" fill={C.blue} />
      <path d="M7.4 8.2 6.5 11h11l-.9-2.8a1 1 0 0 0-1-.7H8.4a1 1 0 0 0-1 .7Z" fill={C.sky} />
      <rect x="10" y="13" width="4" height="1.4" rx=".7" fill={C.blueDark} />
      <circle cx="5.8" cy="13.6" r="1" fill={C.goldLight} />
      <circle cx="18.2" cy="13.6" r="1" fill={C.goldLight} />
      <circle cx="7.5" cy="17.2" r="2.2" fill={C.dark} />
      <circle cx="16.5" cy="17.2" r="2.2" fill={C.dark} />
      <circle cx="7.5" cy="17.2" r=".9" fill={C.silver} />
      <circle cx="16.5" cy="17.2" r=".9" fill={C.silver} />
    </>
  ),
  subscriptions: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2.6" fill={C.purple} />
      <rect x="7.6" y="5" width="8.8" height="13" rx="1.2" fill={C.dark} />
      <path d="M10.6 9v6l4.6-3Z" fill={C.pink} />
      <rect x="10.5" y="3.3" width="3" height=".9" rx=".45" fill={C.white} opacity=".6" />
      <circle cx="12" cy="19.8" r=".8" fill={C.white} opacity=".6" />
    </>
  ),
  leisure: (
    <>
      <path d="M3.5 20.5 8.4 8.4l7.2 7.2Z" fill={C.gold} />
      <path d="M5.4 15.9 8 18.5M6.8 12.4l4.8 4.8" stroke={C.orange} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12.5 8.2c.9-2.1 2.9-2.2 3.4-4.4" stroke={C.purple} strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M15.8 11.6c2.1-.7 3.4.4 4.8-.6" stroke={C.blue} strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <circle cx="18.5" cy="5.5" r="1.3" fill={C.pink} />
      <circle cx="11" cy="3.6" r="1" fill={C.green} />
      <circle cx="20.3" cy="15" r="1" fill={C.red} />
      <rect x="18.6" y="8.2" width="2" height="2" rx=".4" transform="rotate(20 19.6 9.2)" fill={C.green} />
    </>
  ),
  health: (
    <>
      <g transform="rotate(-45 12 12)">
        <rect x="3.5" y="8.3" width="17" height="7.4" rx="3.7" fill={C.white} />
        <path d="M7.2 8.3H12v7.4H7.2a3.7 3.7 0 0 1 0-7.4Z" fill={C.red} />
        <rect x="6" y="9.6" width="3.2" height="1.2" rx=".6" fill={C.white} opacity=".45" />
      </g>
      <circle cx="18.5" cy="18.5" r="3.5" fill={C.green} />
      <path d="M18.5 16.8v3.4M16.8 18.5h3.4" stroke={C.white} strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  home: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="1.6" fill={C.cream} />
      <rect x="10" y="14.2" width="4" height="6.8" rx="1" fill={C.brown} />
      <rect x="15.2" y="12.4" width="2.4" height="2.4" rx=".5" fill={C.sky} />
      <rect x="6.4" y="12.4" width="2.4" height="2.4" rx=".5" fill={C.sky} />
      <path d="M2.6 11.4 12 3.4l9.4 8" stroke={C.red} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="16" y="4.5" width="2.2" height="4" rx=".5" fill={C.red} />
    </>
  ),
  family: (
    <>
      <circle cx="15.8" cy="7.2" r="2.8" fill={C.sky} />
      <path d="M10.6 19.5a5.2 5.2 0 0 1 10.4 0v1H10.6Z" fill={C.blue} />
      <circle cx="8.8" cy="8.8" r="3.2" fill={C.goldLight} />
      <path d="M2.8 20.5a6 6 0 0 1 12 0v.5h-12Z" fill={C.orange} />
    </>
  ),
  projects: (
    <>
      <path d="M7.6 12.2 4.4 15.4v3.2l4.2-1.6Z" fill={C.red} />
      <path d="M16.4 12.2l3.2 3.2v3.2l-4.2-1.6Z" fill={C.red} />
      <path d="M10 16.2h4l-.6 3.2-1.4 2.4-1.4-2.4Z" fill={C.orange} />
      <path d="M11 16.2h2l-.4 2-.6 1.2-.6-1.2Z" fill={C.goldLight} />
      <path d="M12 2.4c3 2 4.6 5.6 4.6 9.6l-1.4 4.2H8.8L7.4 12c0-4 1.6-7.6 4.6-9.6Z" fill={C.white} />
      <circle cx="12" cy="9.5" r="2" fill={C.sky} stroke={C.blue} strokeWidth="1.1" />
    </>
  ),
  other: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="2.2" fill={C.blue} />
      <rect x="13" y="3" width="8" height="8" rx="2.2" fill={C.pink} />
      <rect x="3" y="13" width="8" height="8" rx="2.2" fill={C.green} />
      <rect x="13" y="13" width="8" height="8" rx="2.2" fill={C.gold} />
    </>
  ),
  bolt: (
    <>
      <circle cx="12" cy="12" r="10" fill={C.dark} />
      <path d="M13.2 3.5 6 13.4h5.2L10.4 20.5l7.6-10h-5.4Z" fill={C.gold} />
      <path d="M13.2 3.5 11.2 10.5h1.4Z" fill={C.goldLight} />
    </>
  ),
  water: (
    <>
      <path d="M12 2.5c3.6 4.6 6.6 8.2 6.6 11.8a6.6 6.6 0 0 1-13.2 0c0-3.6 3-7.2 6.6-11.8Z" fill={C.blue} />
      <path d="M12 2.5c3.6 4.6 6.6 8.2 6.6 11.8A6.6 6.6 0 0 1 12 21Z" fill={C.sky} />
      <path d="M8.6 14.4a3.4 3.4 0 0 0 2.6 3.2" stroke={C.white} strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </>
  ),
  shopping: (
    <>
      <path d="M5 8h14l-1 12.6a1.5 1.5 0 0 1-1.5 1.4h-9A1.5 1.5 0 0 1 6 20.6Z" fill={C.pink} />
      <path d="M5 8h14l-.3 3.5H5.3Z" fill="#D9539A" />
      <path d="M9 10.5V6.6a3 3 0 0 1 6 0v3.9" stroke={C.purple} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <circle cx="12" cy="16" r="2" fill={C.goldLight} />
    </>
  ),
  gift: (
    <>
      <rect x="3.5" y="10.5" width="17" height="10.5" rx="1.6" fill={C.pink} />
      <rect x="2.5" y="7.5" width="19" height="4" rx="1.2" fill="#D9539A" />
      <rect x="10.8" y="7.5" width="2.4" height="13.5" fill={C.gold} />
      <path d="M12 7.5C10.5 4.4 7 3.9 7 6.2c0 1.3 2.5 1.3 5 1.3Zm0 0c1.5-3.1 5-3.6 5-1.3 0 1.3-2.5 1.3-5 1.3Z" fill={C.gold} />
    </>
  ),
  heart: (
    <path d="M12 20.5S3 15.3 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2c0 6.1-9 11.3-9 11.3Z" fill={C.red} />
  ),
  education: (
    <>
      <path d="M6 11v4.6c0 1.6 2.7 3 6 3s6-1.4 6-3V11l-6 3Z" fill={C.blueDark} />
      <path d="M12 4 22 9l-10 5L2 9Z" fill={C.blue} />
      <path d="M21 9.4v5" stroke={C.gold} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="21" cy="15.4" r="1.3" fill={C.gold} />
    </>
  ),
  sport: (
    <>
      <circle cx="12" cy="12" r="9" fill={C.white} />
      <path d="m12 8 3 2.2-1.1 3.5h-3.8L9 10.2Z" fill={C.dark} />
      <path d="M12 3v5M15 10.2l4.6-1.8M13.9 13.7l2.8 4.2M10.1 13.7l-2.8 4.2M9 10.2 4.4 8.4" stroke={C.dark} strokeWidth="1.1" />
    </>
  ),
  // ------------------------------------------------------------ revenus
  briefcase: (
    <>
      <path d="M9 6.2V4.8A1.8 1.8 0 0 1 10.8 3h2.4A1.8 1.8 0 0 1 15 4.8v1.4" stroke={C.brownDark} strokeWidth="1.8" fill="none" />
      <rect x="2.5" y="6" width="19" height="14.5" rx="2.6" fill={C.brown} />
      <path d="M2.5 12.2h19" stroke={C.brownDark} strokeWidth="1.4" />
      <rect x="10.2" y="10.4" width="3.6" height="3.6" rx=".9" fill={C.gold} />
    </>
  ),
  salary: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2.2" fill={C.green} />
      <rect x="4" y="8" width="16" height="8" rx="1.2" fill={C.greenDark} />
      <circle cx="12" cy="12" r="2.8" fill={C.cream} />
      <path d="M12 10.6v2.8" stroke={C.greenDark} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="6.5" cy="12" r="1" fill={C.cream} opacity=".7" />
      <circle cx="17.5" cy="12" r="1" fill={C.cream} opacity=".7" />
    </>
  ),
  coins: (
    <>
      <circle cx="10" cy="13" r="7.5" fill={C.gold} />
      <circle cx="10" cy="13" r="5.4" fill={C.goldLight} />
      <path d="M10 10v6M7 13h6" stroke={C.orange} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="18.5" cy="5.5" r="4" fill={C.green} />
      <path d="M18.5 3.8v3.4M16.8 5.5h3.4" stroke={C.white} strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  // ------------------------------------------------------------ coffres
  plane: (
    <>
      <ellipse cx="7" cy="19" rx="4.5" ry="2" fill={C.white} opacity=".85" />
      <path d="M21 3c-.8-.8-2-.7-2.8.1l-3.4 3.4-9.3-2.6L4 5.4l7.6 4.1-3.4 3.4H5.4L4 14.3l3.4 1.6L9 19.3l1.4-1.4v-2.8l3.4-3.4 4.1 7.6 1.5-1.5-2.6-9.3 3.4-3.4c.8-.8.9-2 .1-2.8Z" fill={C.sky} />
      <path d="m11.6 9.5 2.9 2.9-.7.7-3.4-2.8Z" fill={C.blue} />
    </>
  ),
  diamond: (
    <>
      <path d="M7 4h10l4.5 5.2L12 20.5 2.5 9.2Z" fill={C.sky} />
      <path d="M7 4l2.6 5.2H2.5Z" fill={C.white} opacity=".55" />
      <path d="M12 20.5 9.6 9.2h4.8Z" fill={C.blue} opacity=".5" />
      <path d="M2.5 9.2h19M7 4l2.6 5.2L12 4l2.4 5.2L17 4" stroke={C.white} strokeWidth=".9" strokeLinejoin="round" fill="none" opacity=".8" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2.5 20 5.5v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6Z" fill={C.teal} />
      <path d="M12 2.5v19c-4.6-1.4-8-5-8-10v-6Z" fill={C.white} opacity=".14" />
      <path d="m8.4 12 2.5 2.5 4.7-5" stroke={C.white} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  laptop: (
    <>
      <rect x="4" y="4.5" width="16" height="11.5" rx="1.6" fill={C.purple} />
      <rect x="5.5" y="6" width="13" height="8.5" rx=".6" fill={C.dark} />
      <path d="M8 12.2 10.4 10l1.8 1.6L15.6 8.4" stroke={C.green} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M2 17h20l-.9 2.4a1 1 0 0 1-.9.6H3.8a1 1 0 0 1-.9-.6Z" fill={C.silver} />
    </>
  ),
  target: (
    <>
      <circle cx="11" cy="13" r="8.5" fill={C.red} />
      <circle cx="11" cy="13" r="6" fill={C.white} />
      <circle cx="11" cy="13" r="3.5" fill={C.red} />
      <circle cx="11" cy="13" r="1.3" fill={C.white} />
      <path d="M11 13 20 4" stroke={C.gold} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17.6 3.6v2.8h2.8" stroke={C.gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // ------------------------------------------------------------ poches
  cash: (
    <>
      <rect x="4" y="4.5" width="18" height="11" rx="2" fill={C.greenDark} />
      <rect x="2" y="8.5" width="18" height="11" rx="2" fill={C.green} />
      <circle cx="11" cy="14" r="2.6" fill={C.cream} />
      <circle cx="5.5" cy="14" r=".9" fill={C.cream} opacity=".7" />
      <circle cx="16.5" cy="14" r=".9" fill={C.cream} opacity=".7" />
    </>
  ),
  mobile_money: (
    <>
      <rect x="4.5" y="2.5" width="11" height="19" rx="2.6" fill={C.orange} />
      <rect x="6" y="5" width="8" height="12.5" rx="1.1" fill={C.dark} />
      <circle cx="10" cy="11.2" r="2.7" fill={C.gold} />
      <path d="M10 9.8v2.8" stroke={C.orange} strokeWidth="1.1" strokeLinecap="round" />
      <path d="M18.3 8.6a5 5 0 0 1 0 6.8" stroke={C.green} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M20.6 6.4a8.2 8.2 0 0 1 0 11.2" stroke={C.green} strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".55" />
    </>
  ),
  bank: (
    <>
      <path d="M12 2.6 21.5 8h-19Z" fill={C.blue} />
      <circle cx="12" cy="5.9" r="1.1" fill={C.gold} />
      <rect x="3" y="8" width="18" height="1.8" rx=".4" fill={C.blueDark} />
      <rect x="5" y="10.6" width="2" height="7" rx=".5" fill={C.white} />
      <rect x="9" y="10.6" width="2" height="7" rx=".5" fill={C.white} />
      <rect x="13" y="10.6" width="2" height="7" rx=".5" fill={C.white} />
      <rect x="17" y="10.6" width="2" height="7" rx=".5" fill={C.white} />
      <rect x="2.5" y="18.2" width="19" height="2.6" rx=".8" fill={C.blue} />
    </>
  ),
  investment: (
    <>
      <rect x="3" y="14" width="4" height="7" rx="1" fill={C.purple} opacity=".5" />
      <rect x="10" y="10.5" width="4" height="10.5" rx="1" fill={C.purple} opacity=".78" />
      <rect x="17" y="7" width="4" height="14" rx="1" fill={C.purple} />
      <path d="M3 11.2 8 6.8l3.4 2.8L19.6 3" stroke={C.green} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M15.4 3h4.4v4.4" stroke={C.green} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // ------------------------------------------------------------ illustrations
  wallet: (
    <>
      <path d="M4 7.5 15.5 3.6a1.5 1.5 0 0 1 2 1.4v2.5" fill={C.gold} />
      <rect x="2.5" y="7" width="19" height="14" rx="2.6" fill={C.brown} />
      <path d="M15 11.5h6.5v5H15a2.5 2.5 0 0 1 0-5Z" fill={C.brownDark} />
      <circle cx="15.6" cy="14" r="1.1" fill={C.gold} />
    </>
  ),
  receipt: (
    <>
      <path d="M5 2.8h14v18.4l-2.3-1.5-2.4 1.5-2.3-1.5-2.4 1.5-2.3-1.5L5 21.2Z" fill={C.white} />
      <path d="M8 7h8M8 10.5h8M8 14h5" stroke={C.gray} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="16" cy="15" r="2.6" fill={C.green} />
      <path d="m14.9 15 .8.8 1.4-1.5" stroke={C.white} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  envelope: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2.4" fill={C.gold} />
      <path d="m3 6.5 9 6.5 9-6.5" stroke={C.orange} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
      <circle cx="19" cy="17.5" r="3.5" fill={C.green} />
      <path d="M17.6 17.5h2.8M19 16.1v2.8" stroke={C.white} strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  telescope: (
    <>
      <path d="m3.5 11.5 13-6.5 2.2 4.5-13 6.5Z" fill={C.purple} />
      <path d="m15.5 5.4 3.6-1.8 2.2 4.5-3.6 1.8Z" fill={C.blue} />
      <rect x="2.4" y="11" width="3" height="5" rx="1" transform="rotate(-26 3.9 13.5)" fill={C.purpleDark} />
      <path d="m10.5 12.6-3 8.4M11.5 12.2l3 8.8" stroke={C.gray} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="19.5" cy="15" r="1" fill={C.gold} />
      <circle cx="16" cy="18.5" r=".7" fill={C.goldLight} />
      <circle cx="21" cy="19.5" r=".6" fill={C.goldLight} />
    </>
  ),
  search: (
    <>
      <circle cx="10" cy="10" r="6.5" fill={C.sky} opacity=".35" stroke={C.blue} strokeWidth="2.2" />
      <path d="M8 8a3 3 0 0 1 3-1.6" stroke={C.white} strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="m15 15 5.5 5.5" stroke={C.brown} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  safe: (
    <>
      <rect x="3" y="3.5" width="18" height="15.5" rx="2.6" fill={C.dark} stroke={C.gold} strokeWidth="1.6" />
      <circle cx="12" cy="11.2" r="4" fill="none" stroke={C.gold} strokeWidth="1.6" />
      <circle cx="12" cy="11.2" r="1.2" fill={C.gold} />
      <path d="M12 6v1.3M12 15.1v1.3M6.8 11.2h1.3M15.9 11.2h1.3" stroke={C.gold} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6 19v1.6M18 19v1.6" stroke={C.gold} strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  // ------------------------------------------------------------ signaux
  alert: (
    <>
      <circle cx="12" cy="12" r="10" fill={C.red} />
      <path d="M12 6.8v6.2" stroke={C.white} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="16.8" r="1.3" fill={C.white} />
    </>
  ),
  warning: (
    <>
      <path d="M10.3 3.5a2 2 0 0 1 3.4 0l8.3 14.4a2 2 0 0 1-1.7 3H3.7a2 2 0 0 1-1.7-3Z" fill={C.gold} />
      <path d="M12 8.6v5.6" stroke={C.dark} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="17.4" r="1.2" fill={C.dark} />
    </>
  ),
  idea: (
    <>
      <path d="M12 2.5a6.8 6.8 0 0 0-4 12.3c.7.5 1 1.3 1 2.1v.6h6v-.6c0-.8.3-1.6 1-2.1a6.8 6.8 0 0 0-4-12.3Z" fill={C.gold} />
      <path d="M9.5 8.5a3 3 0 0 1 2.5-2" stroke={C.white} strokeWidth="1.4" strokeLinecap="round" fill="none" opacity=".8" />
      <rect x="9" y="18.3" width="6" height="1.6" rx=".8" fill={C.silver} />
      <rect x="9.8" y="20.4" width="4.4" height="1.4" rx=".7" fill={C.gray} />
    </>
  ),
  party: (
    <>
      <circle cx="12" cy="12" r="10" fill={C.green} />
      <path d="m7.5 12.3 3 3 6-6.3" stroke={C.white} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  transfer: (
    <>
      <circle cx="12" cy="12" r="10" fill={C.gray} opacity=".25" />
      <path d="M6.5 9.5h10.5m0 0-3-3m3 3-3 3" stroke={C.sky} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M17.5 14.5H7m0 0 3-3m-3 3 3 3" stroke={C.gold} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  plus: (
    <>
      <circle cx="12" cy="12" r="10" fill={C.green} opacity=".22" />
      <path d="M12 7.5v9M7.5 12h9" stroke={C.green} strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  minus: (
    <>
      <circle cx="12" cy="12" r="10" fill={C.red} opacity=".22" />
      <path d="M7.5 12h9" stroke={C.red} strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
};

/** Icônes d'interface au trait : elles suivent la couleur du texte. */
const UI: Record<string, ReactNode> = {
  "ui-home": (
    <>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19Z" fill="currentColor" opacity=".18" />
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19Z" />
    </>
  ),
  "ui-transactions": (
    <>
      <path d="M7 4v16m0 0-3.5-3.5M7 20l3.5-3.5M17 20V4m0 0-3.5 3.5M17 4l3.5 3.5" />
    </>
  ),
  "ui-vaults": (
    <>
      <rect x="3.5" y="4" width="17" height="14.5" rx="2.4" fill="currentColor" fillOpacity=".18" />
      <circle cx="12" cy="11.2" r="3.4" />
      <path d="M12 7.8v.8M12 13.8v.8M8.6 11.2h.8M14.6 11.2h.8M7 18.5v1.8M17 18.5v1.8" />
    </>
  ),
  "ui-budget": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5V12l6 6" />
      <path d="M12 3.5A8.5 8.5 0 0 1 18 18l-6-6Z" fill="currentColor" opacity=".25" stroke="none" />
    </>
  ),
  "ui-settings": (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>
  ),
  "ui-edit": <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Zm9.5-13.5 4 4" />,
  "ui-close": <path d="M6 6l12 12M18 6 6 18" />,
  "ui-back": <path d="m15 5-7 7 7 7" />,
  "ui-next": <path d="m9 5 7 7-7 7" />,
  "ui-up": <path d="m6 15 6-6 6 6" />,
  "ui-down": <path d="m6 9 6 6 6-6" />,
  "ui-plus": <path d="M12 5v14M5 12h14" />,
  "ui-search": (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  "ui-filter": <path d="M4 6h16M7 12h10M10 18h4" />,
  "ui-trash": <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />,
  "ui-bell": <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" />,
  "ui-trend": <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
  "ui-arrow": <path d="M5 12h14m-5-5 5 5-5 5" />,
  "ui-info": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8v.01" />
    </>
  ),
  "ui-calendar": (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="currentColor" fillOpacity=".12" />
      <path d="M3.5 10h17M8 3v4M16 3v4M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01" />
    </>
  ),
  "ui-out": <path d="M7 17 17 7M9 7h8v8" />,
  "ui-in": <path d="M17 7 7 17m8 0H7V9" />,
  "ui-swap": <path d="M4 9h15m0 0-3.5-3.5M19 9l-3.5 3.5M20 15H5m0 0 3.5-3.5M5 15l3.5 3.5" />,
  "ui-eye": (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "ui-eye-off": <path d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.9 3.7M6.6 6.6C4 8.3 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.5-.6 4.9-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
};

export const ICON_KEYS = Object.keys(ICONS);

/** Icônes proposées dans les sélecteurs. */
export const CATEGORY_ICONS = [
  "food", "taxi", "car", "subscriptions", "leisure", "health", "home", "family", "projects", "bolt", "water",
  "shopping", "gift", "heart", "education", "sport", "plane", "laptop", "briefcase", "salary", "coins", "other",
];
export const VAULT_ICONS = ["home", "car", "education", "plane", "diamond", "shield", "laptop", "target", "heart", "investment", "gift", "sport"];

/** Anciennes données : emoji → clé d'icône. */
const LEGACY: Record<string, string> = {
  "🍽️": "food", "🍽": "food", "🚕": "taxi", "🚗": "car", "📱": "subscriptions", "🎉": "leisure", "💊": "health",
  "🏠": "home", "👪": "family", "🛠️": "projects", "🛠": "projects", "•": "other", "💼": "briefcase", "💰": "salary",
  "🤝": "gift", "➕": "coins", "🎓": "education", "✈️": "plane", "✈": "plane", "💍": "diamond", "🛡️": "shield",
  "🛡": "shield", "💻": "laptop", "🎯": "target",
};

export function resolveIcon(name: string | null | undefined, fallback = "other") {
  if (!name) return fallback;
  if (name in ICONS || name in UI) return name;
  return LEGACY[name] ?? fallback;
}

export function Icon({ name, size = 22, className, title }: { name: string | null | undefined; size?: number; className?: string; title?: string }) {
  const key = resolveIcon(name);
  const ui = key in UI;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className ? `icon ${className}` : "icon"}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      {...(ui ? { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const } : {})}
    >
      {ui ? UI[key] : ICONS[key]}
    </svg>
  );
}

/** Pastille ronde d'icône, teintée par la couleur de l'élément. */
export function IconBadge({ name, color, size = 38, iconSize = 22 }: { name: string | null | undefined; color?: string; size?: number; iconSize?: number }) {
  return (
    <span className="icon-badge" style={{ width: size, height: size, background: color ? `${color}24` : "var(--card-2)" }}>
      <Icon name={name} size={iconSize} />
    </span>
  );
}
