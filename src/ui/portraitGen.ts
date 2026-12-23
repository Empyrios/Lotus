import type { Alignment, PathId, PortraitConfig, RealmId } from '../core/types';
import { PATH_MAP } from '../data/paths';
import { resolvePortraitArtId } from '../data/portraits';
import { REALM_MAP } from '../data/realms';

export interface PortraitRenderOptions {
  gender?: 'male' | 'female';
  path?: PathId;
  alignment?: Alignment;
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

/**
 * Renders an ornamental framed painted Xianxia gongbi portrait.
 * Keeps the legacy function name `renderPortraitSvg` so all UI panels upgrade cleanly.
 */
export function renderPortraitSvg(
  cfg: PortraitConfig,
  opts: PortraitRenderOptions = {},
): string {
  const size = opts.size ?? 84;
  const frame = frameColorForRealm(opts.realm);
  const aura = opts.path ? PATH_MAP[opts.path].color : '#48a888';
  const artId = resolvePortraitArtId(cfg, {
    gender: opts.gender,
    path: opts.path,
    alignment: opts.alignment,
  });
  const cls = opts.className ? `portrait-frame ${opts.className}` : 'portrait-frame';

  return `<div class="${cls}" style="width:${size}px;height:${size}px;--frame:${frame};--aura:${aura};" role="img" aria-label="Cultivator portrait"><img src="./assets/portraits/${artId}.jpg" class="portrait-img" alt="Cultivator portrait" loading="lazy" /></div>`;
}

/**
 * Renders a painterly backdrop-framed portrait for non-NPC foes (beasts, demons, heavenly tribulations).
 */
export function renderEnemyPortraitHtml(
  kind: 'tribulation' | 'beast',
  path: PathId,
  realm: RealmId,
  size = 62,
): string {
  const frame = kind === 'tribulation' ? '#b491f0' : frameColorForRealm(realm);
  const aura = PATH_MAP[path].color;
  const imgName = kind === 'tribulation' ? 'enemy_tribulation.jpg' : 'enemy_wild.jpg';
  return `<div class="portrait-frame portrait-enemy" style="width:${size}px;height:${size}px;--frame:${frame};--aura:${aura};" role="img" aria-label="${kind} portrait"><img src="./assets/portraits/${imgName}" class="portrait-img" alt="${kind}" loading="lazy" /></div>`;
}
