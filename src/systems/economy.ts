import { SeededRNG } from '../core/rng';
import type {
  AuctionLot,
  AuctionState,
  GameState,
  InventoryItem,
  ItemDef,
  PoiNode,
  RegionId,
} from '../core/types';
import { getItemDef, ITEMS } from '../data/items';
import { getRealmDef } from '../data/realms';
import { REGION_MAP } from '../data/regions';
import { addItemToPlayer } from './combat';

export function getRegionalPrice(item: ItemDef, region: RegionId, mode: 'buy' | 'sell'): number {
  const r = REGION_MAP[region];
  const catMult = r.priceMultipliers[item.category] ?? 1.0;
  const base = item.value * catMult;
  return Math.max(1, Math.round(mode === 'buy' ? base * 1.15 : base * 0.58));
}

export function getMarketStock(region: RegionId, factionId?: string): ItemDef[] {
  const r = REGION_MAP[region];
  const tierCap = Math.min(4, Math.max(1, Math.ceil(r.dangerLevel / 2)));
  const rarityRank: Record<string, number> = {
    mortal: 0,
    spirit: 1,
    earth: 2,
    heaven: 3,
    immortal: 4,
    primordial: 5,
  };
  return ITEMS.filter((item) => {
    const rank = rarityRank[item.rarity] ?? 0;
    if (rank > tierCap) return false;
    if (factionId && rank <= tierCap && item.category === 'manual') return true;
    if (item.regions && !item.regions.includes(region)) return false;
    return ['pill', 'herb', 'material', 'weapon', 'armor', 'talisman', 'intel', 'artifact'].includes(item.category);
  }).slice(0, 18);
}

export function buyMarketItem(
  state: GameState,
  itemId: string,
  qty = 1,
): { ok: boolean; message: string } {
  const item = getItemDef(itemId);
  if (!item) return { ok: false, message: 'Item not found.' };
  const unitPrice = getRegionalPrice(item, state.player.region, 'buy');
  const total = unitPrice * qty;
  if (state.player.spiritStones < total) {
    return { ok: false, message: `Requires ${total} spirit stones (have ${state.player.spiritStones}).` };
  }
  state.player.spiritStones -= total;
  addItemToPlayer(state, itemId, qty, !item.unidentifiedByDefault);
  return { ok: true, message: `Bought ${qty}× ${item.name} for ${total} spirit stones.` };
}

export function sellInventoryItem(
  state: GameState,
  uid: string,
  qty = 1,
): { ok: boolean; message: string } {
  const idx = state.player.inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) return { ok: false, message: 'Item not in bag.' };
  const inv = state.player.inventory[idx]!;
  // Unequip check
  if (Object.values(state.player.equipment).includes(uid)) {
    return { ok: false, message: 'Unequip the item before selling.' };
  }
  const item = getItemDef(inv.itemId);
  if (!item) return { ok: false, message: 'Invalid item.' };
  const sellQty = Math.min(qty, inv.qty);
  const qMult =
    inv.quality === 'perfect' ? 1.45 : inv.quality === 'pure' ? 1.2 : inv.quality === 'impure' ? 0.72 : 1;
  const price = Math.max(1, Math.round(getRegionalPrice(item, state.player.region, 'sell') * qMult * sellQty));
  state.player.spiritStones += price;
  inv.qty -= sellQty;
  if (inv.qty <= 0) state.player.inventory.splice(idx, 1);
  return { ok: true, message: `Sold ${sellQty}× ${inv.identified ? item.name : 'Unidentified Relic'} for ${price} stones.` };
}

export function appraiseItem(state: GameState, uid: string): { ok: boolean; message: string } {
  const inv = state.player.inventory.find((i) => i.uid === uid);
  if (!inv) return { ok: false, message: 'Item not found.' };
  if (inv.identified) return { ok: false, message: 'Already identified.' };
  const cost = Math.max(25, Math.round(35 + state.player.attributes.wisdom));
  const freeViaSkill = state.player.primaryPath === 'soul' || state.player.primaryPath === 'wisdom';
  const fee = freeViaSkill ? 0 : cost;
  if (state.player.spiritStones < fee) {
    return { ok: false, message: `Appraisal fee is ${fee} spirit stones.` };
  }
  state.player.spiritStones -= fee;
  inv.identified = true;
  const def = getItemDef(inv.itemId);
  return {
    ok: true,
    message: `Appraised as [${def?.name ?? inv.itemId}] (${def?.rarity.toUpperCase()}). ${fee === 0 ? 'Identified free by your Path insight!' : `Fee: ${fee} stones.`}`,
  };
}

export function startRegionalAuction(
  state: GameState,
  poi: PoiNode,
  rng: SeededRNG,
): AuctionState {
  const pIdx = getRealmDef(state.player.realm).index;
  const pool = ITEMS.filter((i) => {
    const r = i.rarity;
    if (pIdx >= 5) return r === 'heaven' || r === 'immortal' || r === 'earth';
    if (pIdx >= 3) return r === 'earth' || r === 'heaven';
    return r === 'spirit' || r === 'earth';
  });
  const chosen = rng.shuffle(pool).slice(0, 4);
  const lots: AuctionLot[] = chosen.map((item, idx) => ({
    id: `lot_${idx + 1}`,
    itemId: item.id,
    quality: rng.chance(0.2) ? 'pure' : 'standard',
    currentBid: Math.max(40, Math.round(item.value * 0.65)),
    highestBidderId: 'none',
    highestBidderName: 'Starting Ask',
    sold: false,
  }));
  const auction: AuctionState = {
    active: true,
    poiId: poi.id,
    poiName: poi.name,
    dayHeld: state.day,
    lotIndex: 0,
    lots,
    log: [`The Golden Abacus gavel strikes inside ${poi.name}! ${lots.length} rare lots enter the block.`],
  };
  state.activeAuction = auction;
  state.nextAuctionDay = state.day + 180;
  return auction;
}

export function placeAuctionBid(
  state: GameState,
  amount: number,
  rng: SeededRNG,
): { ok: boolean; message: string } {
  const auc = state.activeAuction;
  if (!auc || !auc.active) return { ok: false, message: 'No active auction.' };
  const lot = auc.lots[auc.lotIndex];
  if (!lot || lot.sold) return { ok: false, message: 'Lot already closed.' };
  if (amount <= lot.currentBid) return { ok: false, message: `Bid must exceed ${lot.currentBid} stones.` };
  if (state.player.spiritStones < amount) return { ok: false, message: 'Insufficient spirit stones.' };

  lot.currentBid = amount;
  lot.highestBidderId = 'player';
  lot.highestBidderName = state.player.name;
  auc.log.unshift(`You bid ${amount} spirit stones!`);

  // One or two persistent wealthy NPCs may counter-bid
  const def = getItemDef(lot.itemId);
  const maxVal = (def?.value ?? 100) * 1.45;
  const rivals = state.npcs.filter((n) => n.alive && n.spiritStones > amount * 1.2);
  if (rivals.length > 0 && amount < maxVal && rng.chance(0.55)) {
    const bidder = rng.pick(rivals);
    const raise = Math.round(amount * rng.float(1.12, 1.28));
    if (raise <= bidder.spiritStones) {
      lot.currentBid = raise;
      lot.highestBidderId = bidder.id;
      lot.highestBidderName = bidder.name;
      auc.log.unshift(`${bidder.name} calmly raises to ${raise} spirit stones!`);
      return { ok: true, message: `${bidder.name} outbid you at ${raise} stones.` };
    }
  }
  return { ok: true, message: `You hold the high bid at ${amount} stones.` };
}

export function closeCurrentAuctionLot(state: GameState): string {
  const auc = state.activeAuction;
  if (!auc || !auc.active) return 'No active auction.';
  const lot = auc.lots[auc.lotIndex];
  if (!lot) {
    auc.active = false;
    return 'Auction closed.';
  }
  lot.sold = true;
  const def = getItemDef(lot.itemId);
  let msg = '';
  if (lot.highestBidderId === 'player') {
    state.player.spiritStones = Math.max(0, state.player.spiritStones - lot.currentBid);
    addItemToPlayer(state, lot.itemId, 1, !def?.unidentifiedByDefault, lot.quality as InventoryItem['quality']);
    msg = `Sold to YOU: ${def?.name ?? lot.itemId} for ${lot.currentBid} stones!`;
  } else if (lot.highestBidderId !== 'none') {
    const npc = state.npcs.find((n) => n.id === lot.highestBidderId);
    if (npc) npc.spiritStones = Math.max(0, npc.spiritStones - lot.currentBid);
    msg = `${lot.highestBidderName} claimed ${def?.name ?? lot.itemId} for ${lot.currentBid} stones.`;
  } else {
    msg = `${def?.name ?? lot.itemId} went unsold.`;
  }
  auc.log.unshift(msg);
  if (auc.lotIndex + 1 < auc.lots.length) {
    auc.lotIndex += 1;
  } else {
    auc.active = false;
    auc.log.unshift('The auction gavel falls for the final time.');
  }
  return msg;
}

export function buyRumour(state: GameState, rng: SeededRNG): { ok: boolean; message: string } {
  const cost = 25;
  if (state.player.spiritStones < cost) {
    return { ok: false, message: `Rumour brokers demand ${cost} spirit stones.` };
  }
  state.player.spiritStones -= cost;
  const unclaimed = state.pois.filter((p) => !p.claimedById && (p.kind === 'ruins' || p.kind === 'secret_realm'));
  const target = unclaimed.length > 0 ? rng.pick(unclaimed) : rng.pick(state.pois);
  target.discovered = true;
  const text = target.isSecretRealm
    ? `${target.name} in ${REGION_MAP[target.region].name} cycles open every ${target.openCycleYears} years — coordinates marked on your map.`
    : `Unclaimed relics still rest at ${target.name} in ${REGION_MAP[target.region].name}. Move before rivals beat you there.`;
  state.rumours.unshift({
    id: `rum_${state.day}_${rng.int(100, 999)}`,
    day: state.day,
    title: `Lead: ${target.name}`,
    text,
    region: target.region,
    poiId: target.id,
    accuracy: 'true',
    verified: false,
  });
  return { ok: true, message: `Acquired verified lead on ${target.name} (-${cost} stones).` };
}
