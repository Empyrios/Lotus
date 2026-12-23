import type { PathId, PortraitConfig, RealmId } from '../core/types';
import { PATH_MAP } from '../data/paths';
import { REALM_MAP } from '../data/realms';

export interface PortraitRenderOptions {
  gender?: 'male' | 'female';
  path?: PathId;
  realm?: RealmId;
  size?: number;
  className?: string;
}

function frameColorForRealm(realm?: RealmId): string {
  if (!realm) return '#c9a45c';
  const idx = REALM_MAP[realm].index;
  if (idx >= 8) return '#eb7563';
  if (idx >= 6) return '#b491f0';
  if (idx >= 4) return '#e3c478';
  if (idx >= 2) return '#48a888';
  return '#8a8272';
}

function shade(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

/**
 * Generates a crisp, layered, ink-and-jade Xianxia SVG portrait.
 * 100% procedural, zero external images, instant rendering on mobile.
 */
export function renderPortraitSvg(
  cfg: PortraitConfig,
  opts: PortraitRenderOptions = {},
): string {
  const size = opts.size ?? 84;
  const frame = frameColorForRealm(opts.realm);
  const aura = opts.path ? PATH_MAP[opts.path].color : '#48a888';
  const robeDark = shade(cfg.robeColor, 0.65);
  const robeTrim = '#c9a45c';
  const hairDark = shade(cfg.hairColor, 0.68);
  const skinShadow = shade(cfg.skinTone, 0.88);
  const isFem = opts.gender === 'female';

  // Back hair layer
  let backHair = '';
  if (cfg.hairStyle === 1 || cfg.hairStyle === 2 || cfg.hairStyle === 4) {
    backHair = `<path d="M24 44 C18 62 18 82 22 98 L78 98 C82 82 82 62 76 44 Z" fill="${hairDark}"/>`;
  } else if (cfg.hairStyle === 3) {
    backHair = `<path d="M22 36 L14 66 L26 60 L18 86 L34 78 L66 78 L82 86 L74 60 L86 66 L78 36 Z" fill="${hairDark}"/>`;
  }

  // Topknot / Loops / Crown hair
  let topHair = '';
  if (cfg.hairStyle === 0) {
    topHair = `<circle cx="50" cy="18" r="10" fill="${cfg.hairColor}" stroke="${hairDark}" stroke-width="1"/>
               <rect x="40" y="22" width="20" height="4" rx="2" fill="${robeTrim}"/>`;
  } else if (cfg.hairStyle === 4) {
    topHair = `<circle cx="32" cy="24" r="8" fill="${cfg.hairColor}" stroke="${hairDark}" stroke-width="1"/>
               <circle cx="68" cy="24" r="8" fill="${cfg.hairColor}" stroke="${hairDark}" stroke-width="1"/>
               <circle cx="32" cy="24" r="3" fill="${robeTrim}"/>
               <circle cx="68" cy="24" r="3" fill="${robeTrim}"/>`;
  } else if (cfg.hairStyle === 2) {
    topHair = `<path d="M40 24 Q50 10 60 24 Z" fill="${cfg.hairColor}"/>
               <path d="M58 24 Q74 28 78 44" fill="none" stroke="${robeTrim}" stroke-width="2.5"/>`;
  }

  // Bangs
  const bangs =
    cfg.hairStyle === 5
      ? `<path d="M28 40 Q32 22 50 22 Q68 22 72 40 Q62 30 50 36 Q38 30 28 40 Z" fill="${cfg.hairColor}"/>`
      : `<path d="M26 46 Q28 20 50 20 Q72 20 74 46 Q68 33 58 34 Q52 40 50 30 Q45 40 39 34 Q32 34 26 46 Z" fill="${cfg.hairColor}"/>`;

  // Robe layer
  let robe = `<path d="M12 100 L22 74 L40 66 L50 76 L60 66 L78 74 L88 100 Z" fill="${cfg.robeColor}" stroke="${robeDark}" stroke-width="1.2"/>
              <path d="M40 66 L50 86 L60 66" fill="none" stroke="${robeTrim}" stroke-width="2.4"/>
              <path d="M45 78 L58 100" stroke="${robeDark}" stroke-width="1.5"/>`;
  if (cfg.robeStyle === 1) {
    robe += `<path d="M28 74 L38 58 L44 68 M72 74 L62 58 L56 68" fill="${robeDark}" stroke="${robeTrim}" stroke-width="1.5"/>`;
  } else if (cfg.robeStyle === 2) {
    robe += `<path d="M32 70 L32 100 M68 70 L68 100" stroke="${robeTrim}" stroke-width="1.8" opacity="0.7"/>`;
  } else if (cfg.robeStyle === 3) {
    robe += `<path d="M12 78 Q22 66 36 72 L30 90 L12 88 Z" fill="#5e6469" stroke="${robeTrim}" stroke-width="1.4"/>
             <path d="M88 78 Q78 66 64 72 L70 90 L88 88 Z" fill="#5e6469" stroke="${robeTrim}" stroke-width="1.4"/>`;
  } else if (cfg.robeStyle === 4) {
    robe += `<path d="M16 100 C12 46 22 14 50 12 C78 14 88 46 84 100 L72 100 C74 52 70 28 50 26 C30 28 26 52 28 100 Z" fill="${robeDark}" opacity="0.88" stroke="${robeTrim}" stroke-width="1"/>`;
  }

  // Accessories
  let accessory = '';
  if (cfg.accessory === 1) {
    accessory = `<line x1="28" y1="18" x2="72" y2="21" stroke="${robeTrim}" stroke-width="2.2"/>
                 <circle cx="72" cy="21" r="3" fill="#63d9b2"/>`;
  } else if (cfg.accessory === 2) {
    accessory = `<path d="M27 36 Q50 32 73 36" fill="none" stroke="#53c49d" stroke-width="3.2"/>
                 <circle cx="50" cy="34" r="3.4" fill="${robeTrim}"/>`;
  } else if (cfg.accessory === 3) {
    accessory = `<path d="M58 42 L65 56" stroke="#8f3028" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`;
  } else if (cfg.accessory === 4) {
    accessory = `<circle cx="28" cy="54" r="2.2" fill="#5ee0b2"/><circle cx="72" cy="54" r="2.2" fill="#5ee0b2"/>`;
  } else if (cfg.accessory === 5) {
    accessory = `<path d="M31 52 Q50 68 69 52 L66 64 Q50 74 34 64 Z" fill="${robeDark}" stroke="${robeTrim}" stroke-width="1.2"/>`;
  }

  const eyeH = isFem ? 3.2 : 2.3;
  const mouth = isFem
    ? `<path d="M45 60 Q50 63 55 60" fill="none" stroke="#a85b52" stroke-width="1.6" stroke-linecap="round"/>`
    : `<path d="M44 60 Q50 61.5 56 60" fill="none" stroke="#7d4a40" stroke-width="1.5" stroke-linecap="round"/>`;

  const browY = isFem ? 43 : 42;
  const uid = `pg_${cfg.hairStyle}_${cfg.robeStyle}_${Math.abs(frame.charCodeAt(1) + aura.charCodeAt(1))}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" class="${opts.className ?? 'portrait-svg'}" role="img" aria-label="Cultivator portrait">
    <defs>
      <radialGradient id="${uid}" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="${aura}" stop-opacity="0.32"/>
        <stop offset="70%" stop-color="#141c1a" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#0b0f0e" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <rect x="1" y="1" width="98" height="98" rx="10" fill="url(#${uid})" stroke="${frame}" stroke-width="2.5"/>
    <circle cx="50" cy="40" r="28" fill="none" stroke="${aura}" stroke-width="1" opacity="0.35"/>
    ${backHair}
    ${robe}
    <rect x="43" y="58" width="14" height="16" rx="4" fill="${skinShadow}"/>
    <path d="M31 40 Q31 66 50 68 Q69 66 69 40 Q69 24 50 24 Q31 24 31 40 Z" fill="${cfg.skinTone}"/>
    <ellipse cx="29.5" cy="48" rx="3" ry="5" fill="${cfg.skinTone}"/>
    <ellipse cx="70.5" cy="48" rx="3" ry="5" fill="${cfg.skinTone}"/>
    <path d="M36 ${browY} Q41 ${browY - 2.5} 45 ${browY}" fill="none" stroke="${cfg.hairColor}" stroke-width="1.6"/>
    <path d="M55 ${browY} Q59 ${browY - 2.5} 64 ${browY}" fill="none" stroke="${cfg.hairColor}" stroke-width="1.6"/>
    <ellipse cx="41" cy="47.5" rx="3.4" ry="${eyeH}" fill="#f4efe6"/>
    <ellipse cx="59" cy="47.5" rx="3.4" ry="${eyeH}" fill="#f4efe6"/>
    <circle cx="41" cy="47.5" r="2" fill="${cfg.eyeColor}"/>
    <circle cx="59" cy="47.5" r="2" fill="${cfg.eyeColor}"/>
    <path d="M50 48 L48.5 54.5 L51.5 54.5" fill="none" stroke="${skinShadow}" stroke-width="1.1"/>
    ${mouth}
    ${bangs}
    ${topHair}
    ${accessory}
    <rect x="3" y="3" width="94" height="94" rx="8" fill="none" stroke="${frame}" stroke-width="0.8" opacity="0.45"/>
  </svg>`;
}
