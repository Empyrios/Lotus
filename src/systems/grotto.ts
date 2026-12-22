import type { GameState } from '../core/types';

export interface GrottoTickSummary {
  essenceGained: number;
  herbsProduced: number;
  calamityReady: boolean;
  notes: string[];
}

export function advanceInnerGrotto(state: GameState, elapsedDays: number): GrottoTickSummary {
  const g = state.player.grotto;
  if (!g.unlocked || elapsedDays <= 0) {
    return { essenceGained: 0, herbsProduced: 0, calamityReady: false, notes: [] };
  }

  const dilatedDays = elapsedDays * g.timeDilation;
  const essenceRatePerDay = (0.35 * g.spiritVeins + 0.12 * g.grade) * (g.stability / 100);
  const essenceGained = Math.floor(dilatedDays * essenceRatePerDay);
  g.immortalEssence += essenceGained;

  const herbsProduced = Math.floor((dilatedDays / 45) * g.herbPlots);
  g.daysUntilCalamity = Math.max(0, g.daysUntilCalamity - dilatedDays);

  const notes: string[] = [];
  if (essenceGained > 0) {
    notes.push(`Grotto distilled +${essenceGained} Immortal Essence.`);
  }
  if (herbsProduced > 0) {
    const existing = state.player.inventory.find(
      (i) => i.itemId === 'starlight_moss' && i.quality === 'pure',
    );
    if (existing) {
      existing.qty += herbsProduced;
    } else {
      state.uidCounter += 1;
      state.player.inventory.push({
        uid: `item_${state.uidCounter}`,
        itemId: 'starlight_moss',
        qty: herbsProduced,
        quality: 'pure',
        enhancement: 0,
        identified: true,
      });
    }
    notes.push(`Grotto plots yielded ${herbsProduced}× Abyssal Starlight Moss.`);
  }

  const calamityReady = g.daysUntilCalamity <= 0;
  if (calamityReady) {
    notes.push('EARTHLY CALAMITY imminent inside your Inner Grotto!');
  }

  if (notes.length > 0) {
    g.productionLog = [...notes, ...g.productionLog].slice(0, 12);
  }

  return { essenceGained, herbsProduced, calamityReady, notes };
}

export function upgradeGrottoFeature(
  state: GameState,
  feature: 'spiritVeins' | 'herbPlots' | 'beastPens' | 'formationLevel',
): { ok: boolean; message: string } {
  const g = state.player.grotto;
  if (!g.unlocked) return { ok: false, message: 'Reach Grotto Immortal realm to open an Inner Grotto.' };
  const currentLevel = g[feature];
  const essenceCost = 60 + currentLevel * 45;
  const crystalIdx = state.player.inventory.findIndex((i) => i.itemId === 'grotto_source_crystal');

  if (g.immortalEssence < essenceCost) {
    return { ok: false, message: `Requires ${essenceCost} Immortal Essence (have ${g.immortalEssence}).` };
  }

  g.immortalEssence -= essenceCost;
  g[feature] += 1;
  g.stability = Math.min(100, g.stability + (feature === 'formationLevel' ? 12 : 4));
  if (crystalIdx >= 0) {
    const c = state.player.inventory[crystalIdx]!;
    c.qty -= 1;
    if (c.qty <= 0) state.player.inventory.splice(crystalIdx, 1);
    g.qiDensity = Number((g.qiDensity + 0.3).toFixed(2));
  }

  const labelMap = {
    spiritVeins: 'Spirit Veins',
    herbPlots: 'Herb Plots',
    beastPens: 'Beast Pens',
    formationLevel: 'Calamity Formation',
  };
  const msg = `Upgraded ${labelMap[feature]} to Level ${g[feature]} (-${essenceCost} Essence).`;
  g.productionLog.unshift(msg);
  g.productionLog = g.productionLog.slice(0, 12);
  return { ok: true, message: msg };
}

export function setGrottoTimeDilation(state: GameState, rate: number): void {
  const g = state.player.grotto;
  if (!g.unlocked) return;
  g.timeDilation = Math.min(8, Math.max(1, Math.round(rate)));
}
