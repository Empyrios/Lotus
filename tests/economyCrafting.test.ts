import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { applyMajorBreakthroughSuccess } from '../src/systems/cultivation';
import { advanceInnerGrotto } from '../src/systems/grotto';

describe('Economy, Crafting, Sects & Inner Grotto', () => {
  it('supports buying, selling, appraising, crafting, and auctions', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Trader',
      gender: 'male',
      backgroundId: 'reincarnated_remnant',
      spiritRootId: 'jade_lotus_root',
      constitutionId: 'luck_thread',
      primaryPath: 'alchemy',
      seedLabel: 'ECON-1',
    });

    const p = engine.currentState.player;
    p.spiritStones = 600;
    const buyRes = engine.buyItem('spirit_grass', 4);
    expect(buyRes.ok).toBe(true);

    // Appraise starting unidentified relic
    const relic = p.inventory.find((i) => !i.identified);
    expect(relic).toBeDefined();
    const appRes = engine.appraise(relic!.uid);
    expect(appRes.ok).toBe(true);
    expect(relic!.identified).toBe(true);

    // Craft minor healing salve
    const craftRes = engine.craft('rec_healing_salve', 'steady');
    expect(craftRes.ok).toBe(true);

    // Open auction & place bid
    const auc = engine.openAuction();
    expect(auc.active).toBe(true);
    const ask = auc.lots[0]!.currentBid + 20;
    const bidRes = engine.bidAuction(ask);
    expect(bidRes.ok).toBe(true);
    engine.nextAuctionLot();
    expect(auc.lots[0]!.sold).toBe(true);
  });

  it('supports joining sects, accepting missions, and unlocking the Inner Grotto', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Aspirant',
      gender: 'female',
      backgroundId: 'village_orphan',
      spiritRootId: 'pure_single_root',
      constitutionId: 'clear_mind',
      primaryPath: 'sword',
      seedLabel: 'SECT-1',
    });

    const j = engine.joinSect('jade_pavilion');
    expect(j.ok).toBe(true);
    expect(engine.currentState.player.factionId).toBe('jade_pavilion');

    const mission = engine.currentState.availableMissions[0]!;
    expect(engine.acceptSectMission(mission.id).ok).toBe(true);

    // Unlock Inner Grotto upon entering Grotto Immortal realm
    applyMajorBreakthroughSuccess(engine.currentState, 'grotto_immortal');
    expect(engine.currentState.player.grotto.unlocked).toBe(true);

    const gSummary = advanceInnerGrotto(engine.currentState, 60);
    expect(gSummary.essenceGained).toBeGreaterThan(0);
    expect(gSummary.herbsProduced).toBeGreaterThan(0);
  });
});
