import { CATEGORY_ART, LOAD_ART, artKeyForService } from "./artChoice";

/*
  Small flat illustrations for services, categories and load sizes. Inline SVG, so there is nothing to download
  and nothing to jump while it loads. Every picture sits on the same soft blue tile, in DryMe's blues.

  They are decoration only: the name, rate and size are always text beside them, so each one is aria-hidden.
*/

const BG = "#E5F0FA";    // blue-100
const B2 = "#CBE0F3";    // blue-200
const B3 = "#A3C8E9";    // blue-300
const B4 = "#6FA8DB";    // blue-400
const B6 = "#2B6FB4";    // blue-600 (brand)
const B8 = "#1D4A78";    // blue-800
const INK = "#475569";   // slate-600
const WHITE = "#FFFFFF";
const GOLD = "#F5B83D";  // the one warm accent: tags, buttons, a tie

const round = { strokeLinecap: "round", strokeLinejoin: "round" };

const DRAWINGS = {
  // ----- categories -----
  folded: (
    <>
      <rect x="11" y="41" width="42" height="11" rx="3.5" fill={B3} />
      <rect x="13" y="30" width="38" height="12" rx="3.5" fill={B4} />
      <rect x="15" y="19" width="34" height="12" rx="3.5" fill={B6} />
      <path d="M21 25h22" stroke={WHITE} strokeWidth="2" opacity=".7" {...round} />
    </>
  ),
  "folded-iron": (
    <>
      <rect x="5" y="41" width="24" height="9" rx="3" fill={B3} />
      <rect x="6" y="32" width="22" height="10" rx="3" fill={B4} />
      <rect x="7" y="23" width="20" height="10" rx="3" fill={B6} />
      <path d="M32 46h25c2 0 3-1.6 2.4-3.4C57.6 36 52 31 45 31h-6c-5 0-7 6-7 15z" fill={B8} />
      <rect x="30" y="46" width="30" height="5" rx="2.5" fill={INK} />
      <path d="M38 40c2-6 9-6 13-1" fill="none" stroke={B2} strokeWidth="3.2" {...round} />
      <path d="M42 25c-2-3 2-4 0-7M49 25c-2-3 2-4 0-7" fill="none" stroke={B4} strokeWidth="2" {...round} />
    </>
  ),
  "garment-bag": (
    <>
      <path d="M32 9v5" stroke={INK} strokeWidth="2.6" {...round} />
      <path d="M32 9a3.2 3.2 0 1 1 3.2 3.2" fill="none" stroke={INK} strokeWidth="2.6" {...round} />
      <path d="M32 14 17 24h30z" fill="none" stroke={INK} strokeWidth="2.6" {...round} />
      <rect x="17" y="24" width="30" height="31" rx="6" fill={B6} />
      <path d="M32 27v25" stroke={WHITE} strokeWidth="1.8" strokeDasharray="2.5 2.5" opacity=".8" />
      <path d="M40 32l1.2 2.8 2.8 1.2-2.8 1.2L40 40l-1.2-2.8-2.8-1.2 2.8-1.2z" fill={GOLD} />
    </>
  ),
  iron: (
    <>
      <path d="M11 44h39c4 0 6.5-3 5.4-6.6C53 29 46 24 38 24H29c-9 0-15 7-18 20z" fill={B6} />
      <rect x="9" y="44" width="48" height="6" rx="3" fill={INK} />
      <path d="M24 33c5-9 15-9 20-1" fill="none" stroke={B2} strokeWidth="4.5" {...round} />
      <circle cx="46" cy="38" r="2.2" fill={GOLD} />
      <path d="M17 18c-2-3 2-4 0-7M25 16c-2-3 2-4 0-7" fill="none" stroke={B4} strokeWidth="2" {...round} />
    </>
  ),
  duvet: (
    <>
      <rect x="9" y="17" width="46" height="32" rx="9" fill={B3} />
      <rect x="9" y="17" width="46" height="11" rx="9" fill={B4} />
      <path d="M9 36h46M24 28v21M40 28v21" stroke={B6} strokeWidth="1.8" strokeDasharray="3 3" opacity=".75" />
    </>
  ),
  hanger: (
    <>
      <path d="M32 18a4 4 0 1 1 4 4" fill="none" stroke={INK} strokeWidth="3" {...round} />
      <path d="M32 22 13 40a2.6 2.6 0 0 0 1.7 4.6H49.3A2.6 2.6 0 0 0 51 40z" fill={B3} stroke={B6} strokeWidth="3" strokeLinejoin="round" />
      <rect x="22" y="48" width="20" height="7" rx="3" fill={GOLD} />
    </>
  ),

  // ----- single items -----
  suit: (
    <>
      <path d="M22 13l10 6 10-6 13 8-4 31H13L9 21z" fill={B6} />
      <path d="M22 13l10 25 10-25-10 6z" fill={WHITE} />
      <path d="M22 13l6 21 4 4V19zM42 13l-6 21-4 4V19z" fill={B8} />
      <path d="M32 22l2.6 4.2L32 36l-2.6-9.8z" fill={GOLD} />
      <circle cx="33" cy="45" r="1.6" fill={B2} />
    </>
  ),
  shirt: (
    <>
      <path d="M22 13l10 4 10-4 14 8-6 9-5-3v26H19V27l-5 3-6-9z" fill={B6} />
      <path d="M26 14l6 8 6-8" fill="none" stroke={WHITE} strokeWidth="2.6" {...round} />
      <circle cx="32" cy="31" r="1.4" fill={B2} />
      <circle cx="32" cy="39" r="1.4" fill={B2} />
      <circle cx="32" cy="47" r="1.4" fill={B2} />
    </>
  ),
  dress: (
    <>
      <path d="M25 11h4l3 10 3-10h4l-3 16 13 26H15l13-26z" fill={B6} />
      <rect x="27" y="26" width="10" height="3.6" rx="1.8" fill={GOLD} />
      <path d="M20 46h24" stroke={B2} strokeWidth="1.8" opacity=".7" {...round} />
    </>
  ),
  trousers: (
    <>
      <path d="M20 11h24l4 43H35l-3-26-3 26H16z" fill={B6} />
      <rect x="20" y="11" width="24" height="6" rx="2" fill={B4} />
      <path d="M32 17v11" stroke={B2} strokeWidth="1.8" {...round} />
      <path d="M23 21h5" stroke={B2} strokeWidth="1.8" {...round} />
    </>
  ),
  blanket: (
    <>
      <rect x="10" y="40" width="44" height="12" rx="4" fill={B3} />
      <rect x="12" y="29" width="40" height="12" rx="4" fill={B4} />
      <rect x="14" y="18" width="36" height="12" rx="4" fill={B6} />
      <path d="M20 22.5h24M20 26h24" stroke={WHITE} strokeWidth="1.8" opacity=".7" {...round} />
      <path d="M44 33.5l1.3 1.4 1.3-1.4a1.6 1.6 0 1 0-2.6-1.8 1.6 1.6 0 1 0 0 3.2z" fill={GOLD} />
    </>
  ),
  sheets: (
    <>
      <rect x="9" y="43" width="46" height="10" rx="3.5" fill={B4} />
      <rect x="11" y="36" width="42" height="9" rx="3.5" fill={B3} />
      <path d="M15 22q17-6 34 0q-3 7 0 14q-17 5-34 0q3-7 0-14z" fill={WHITE} stroke={B6} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M23 29h18" stroke={B3} strokeWidth="2" {...round} />
    </>
  ),
  curtain: (
    <>
      <path d="M9 15h46" stroke={INK} strokeWidth="3" {...round} />
      <circle cx="9" cy="15" r="2.4" fill={INK} />
      <circle cx="55" cy="15" r="2.4" fill={INK} />
      <path d="M13 17c6 8 6 22 0 36h15c-4-14-4-26-1-36z" fill={B4} />
      <path d="M51 17c-6 8-6 22 0 36H36c4-14 4-26 1-36z" fill={B6} />
    </>
  ),
  carpet: (
    <>
      <rect x="9" y="22" width="46" height="24" rx="3" fill={B6} />
      <rect x="14" y="27" width="36" height="14" rx="2" fill="none" stroke={B2} strokeWidth="2" />
      <path d="M32 28.5l8 5.5-8 5.5-8-5.5z" fill={B3} />
      <path d="M10 18.5h44M10 50h44" stroke={B3} strokeWidth="4" strokeDasharray="2 3" />
    </>
  ),
  towel: (
    <>
      <rect x="10" y="22" width="44" height="26" rx="6" fill={B4} />
      <rect x="10" y="30" width="44" height="3.4" fill={WHITE} opacity=".85" />
      <rect x="10" y="37" width="44" height="3.4" fill={WHITE} opacity=".85" />
      <path d="M16 22v-3M24 22v-3M32 22v-3M40 22v-3M48 22v-3" stroke={B6} strokeWidth="2" {...round} />
    </>
  ),

  // ----- how much laundry -----
  "bag-small": (
    <>
      <rect x="23" y="19" width="19" height="9" rx="3" fill={WHITE} />
      <path d="M17 27h30l-2.4 27H19.4z" fill={B4} />
      <path d="M25 27v-5a7 7 0 0 1 14 0v5" fill="none" stroke={B6} strokeWidth="3" {...round} />
    </>
  ),
  basket: (
    <>
      <path d="M13 29c3-12 14-13 19-8 5-6 16-4 19 8z" fill={WHITE} stroke={B3} strokeWidth="2" strokeLinejoin="round" />
      <path d="M11 29h42l-5 25H16z" fill={B4} />
      <path d="M14 37h36M16.5 45h31" stroke={WHITE} strokeWidth="2" opacity=".65" />
    </>
  ),
  "basket-full": (
    <>
      <path d="M10 29c0-17 16-19 22-12 6-9 22-6 22 12z" fill={WHITE} stroke={B3} strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 22c3-4 8-4 11 0" fill="none" stroke={B4} strokeWidth="3" {...round} />
      <circle cx="43" cy="22" r="3.4" fill={GOLD} />
      <path d="M8 29h48l-5 26H13z" fill={B6} />
      <path d="M12 38h40M14.5 47h35" stroke={WHITE} strokeWidth="2" opacity=".5" />
    </>
  ),
  duffel: (
    <>
      <rect x="5" y="35" width="19" height="17" rx="5" fill={B4} />
      <path d="M10 35v-3a4 4 0 0 1 8 0v3" fill="none" stroke={B6} strokeWidth="2.4" {...round} />
      <rect x="18" y="24" width="41" height="29" rx="14" fill={B6} />
      <path d="M26 25c1-9 21-9 22 0" fill="none" stroke={B8} strokeWidth="3.2" {...round} />
      <path d="M38.5 26v27" stroke={WHITE} strokeWidth="1.8" strokeDasharray="2.5 2.5" opacity=".7" />
      <rect x="45" y="36" width="9" height="6" rx="2" fill={GOLD} />
    </>
  ),
};

/** A picture by its key. `size` is the tile's width and height in px. */
export function Art({ kind, size = 48, className = "" }) {
  const drawing = DRAWINGS[kind] || DRAWINGS.hanger;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      data-art={DRAWINGS[kind] ? kind : "hanger"}
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="14" fill={BG} />
      {drawing}
    </svg>
  );
}

export const CategoryArt = ({ category, ...rest }) => <Art kind={CATEGORY_ART[category] || CATEGORY_ART.other} {...rest} />;

export const LoadArt = ({ size: loadSize, px = 48, ...rest }) => <Art kind={LOAD_ART[loadSize] || LOAD_ART.medium} size={px} {...rest} />;

// A single service: by its name when it's something we have a picture of (Suit, Duvet, Curtains...), else its category.
export const ServiceArt = ({ service, ...rest }) => <Art kind={artKeyForService(service)} {...rest} />;

export default ServiceArt;