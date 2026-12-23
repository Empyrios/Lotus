import type { GameEngine } from '../core/gameState';
import {
  deleteSlot,
  exportSaveJson,
  listSaves,
  MANUAL_SLOTS,
} from '../core/save';
import { formatWorldDate } from '../core/time';
import { getItemDef } from '../data/items';
import { RECIPES } from '../data/recipes';
import { REGION_MAP, REGIONS } from '../data/regions';
import { canCraftRecipe } from '../systems/crafting';
import { getMarketStock, getRegionalPrice } from '../systems/economy';
import { RANK_LABELS } from '../systems/factions';
import { getEstimatedNpcRealm } from '../systems/npcSim';
import { h } from './helpers';
import { renderPortraitSvg } from './portraitGen';

export function renderWorldMapPanel(engine: GameEngine, onClose: () => void): HTMLElement {
  const s = engine.currentState;
  const body = h('div', { className: 'modal-body' });

  const canvas = h('canvas', { className: 'world-map-canvas', width: 588, height: 378 }) as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const sx = canvas.width / s.mapWidth;
  const sy = canvas.height / s.mapHeight;

  // Render tiles
  const terrainColor: Record<string, string> = {
    plains: '#3c5244',
    forest: '#284237',
    mountain: '#5e666c',
    water: '#1e4254',
    desert: '#78513c',
    swamp: '#2d453f',
    spirit_vein: '#389982',
    ruins: '#5e5850',
    forbidden_zone: '#392847',
    snow: '#7e99a8',
    volcanic: '#4a2c26',
  };

  for (let y = 0; y < s.mapHeight; y++) {
    for (let x = 0; x < s.mapWidth; x++) {
      const t = s.tiles[y * s.mapWidth + x]!;
      ctx.fillStyle = t.explored ? (terrainColor[t.terrain] ?? '#333') : '#121716';
      ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
    }
  }

  // Discovered POIs
  for (const poi of s.pois) {
    if (!poi.discovered) continue;
    ctx.fillStyle = poi.isSecretRealm && poi.openState === 'open'
      ? '#c89cff'
      : poi.kind === 'sect_hq'
        ? '#5ee0b2'
        : '#e8c76f';
    ctx.beginPath();
    ctx.arc(poi.x * sx, poi.y * sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.player.x * sx, s.player.y * sy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  body.appendChild(h('div', { className: 'world-map-wrap' }, [canvas]));
  body.appendChild(
    h('div', { className: 'row-flex spacer-top' }, REGIONS.map((r) =>
      h('span', { className: 'badge', style: `color:${r.accentColor};border-color:${r.accentColor};` }, [
        `${r.name} (D${r.dangerLevel})`,
      ]),
    )),
  );
  body.appendChild(
    h('div', { className: 'muted spacer-top' }, [
      'Click any discovered landmark below to fast travel across the 144×144 Nine-Petal Continent (consumes travel days).',
    ]),
  );

  const list = h('div', { className: 'panel-grid spacer-top' });
  for (const poi of s.pois.filter((p) => p.discovered)) {
    const btn = h('button', { className: 'btn btn-sm btn-jade' }, ['Fast Travel']);
    btn.addEventListener('click', () => {
      engine.fastTravelToPoi(poi.id);
      onClose();
    });
    const status = poi.isSecretRealm
      ? ` · [${poi.openState?.toUpperCase()}]`
      : poi.claimedByName
        ? ` · Claimed by ${poi.claimedByName}`
        : '';
    list.appendChild(
      h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, [`${poi.name}${status}`]),
        h('div', { className: 'muted' }, [
          `${REGION_MAP[poi.region].name} · Danger ${poi.dangerLevel} · Qi +${poi.qiBonus}`,
        ]),
        h('div', { className: 'spacer-top' }, [btn]),
      ]),
    );
  }
  body.appendChild(list);
  return body;
}

export function renderNpcDirectoryPanel(engine: GameEngine, onClose: () => void): HTMLElement {
  const s = engine.currentState;
  const body = h('div', { className: 'modal-body' });

  const sorted = [...s.npcs].filter((n) => n.alive).sort((a, b) => {
    const am = a.metPlayer ? 1 : 0;
    const bm = b.metPlayer ? 1 : 0;
    if (am !== bm) return bm - am;
    return (b.relationships['player']?.affinity ?? 0) - (a.relationships['player']?.affinity ?? 0);
  });

  body.appendChild(
    h('p', { className: 'muted', style: 'margin-top:0;' }, [
      `${sorted.length} persistent cultivators roam the Nine-Petal Continent (${s.npcs.filter((n) => !n.alive).length} deceased). Higher Wisdom exposes concealed realms.`,
    ]),
  );

  const grid = h('div', { className: 'panel-grid' });
  for (const npc of sorted.slice(0, 36)) {
    const rel = npc.relationships['player'];
    const fac = npc.factionId ? s.factions[npc.factionId]?.name : 'Independent';
    const pDiv = h('div');
    pDiv.innerHTML = renderPortraitSvg(npc.portrait, {
      gender: npc.gender,
      path: npc.path,
      realm: npc.realm,
      size: 52,
    });
    const card = h('div', { className: 'card' }, [
      h('div', { className: 'npc-header' }, [
        pDiv,
        h('div', {}, [
          h('div', { className: 'card-title' }, [`${npc.name} · ${npc.title}`]),
          h('div', { className: 'muted' }, [
            `${getEstimatedNpcRealm(npc, s.player.attributes.wisdom)} · ${npc.path.toUpperCase()}`,
          ]),
        ]),
      ]),
      h('div', { className: 'stat-row' }, ['Faction', fac ?? 'Independent']),
      h('div', { className: 'stat-row' }, ['Last Region', REGION_MAP[npc.lastKnownRegion].name]),
      h('div', { className: 'stat-row' }, ['Relation', `${rel?.tag ?? 'stranger'} (${rel?.affinity ?? 0})`]),
      h('div', { className: 'stat-row' }, ['Wealth', `${npc.spiritStones} stones`]),
    ]);
    const actions = h('div', { className: 'row-flex spacer-top' });
    const mk = (label: string, act: 'talk' | 'gift' | 'spar' | 'ambush' | 'rumour', cls = 'btn btn-sm') => {
      const b = h('button', { className: cls }, [label]);
      b.addEventListener('click', () => {
        engine.interactNpc(npc.id, act);
        if (act === 'spar' || act === 'ambush') onClose();
      });
      return b;
    };
    actions.append(
      mk('Talk', 'talk'),
      mk('Gift 30', 'gift'),
      mk('Rumour', 'rumour'),
      mk('Spar', 'spar', 'btn btn-jade btn-sm'),
      mk('Ambush', 'ambush', 'btn btn-danger btn-sm'),
    );
    card.appendChild(actions);
    grid.appendChild(card);
  }
  body.appendChild(grid);
  return body;
}

export function renderSectPanel(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const body = h('div', { className: 'modal-body' });
  const myFid = s.player.factionId;
  const myFac = myFid ? s.factions[myFid] : undefined;

  if (myFac) {
    const leaveBtn = h('button', { className: 'btn btn-danger btn-sm' }, ['Leave / Defect']);
    leaveBtn.addEventListener('click', () => engine.leaveSect());
    const promBtn = h('button', { className: 'btn btn-gold btn-sm' }, ['Request Promotion']);
    promBtn.addEventListener('click', () => engine.promoteSect());

    body.appendChild(
      h('div', { className: 'card', style: 'border-color:var(--gold);margin-bottom:12px;' }, [
        h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
          h('div', { className: 'card-title' }, [`Your Sect: ${myFac.name}`]),
          h('div', { className: 'row-flex' }, [promBtn, leaveBtn]),
        ]),
        h('div', { className: 'stat-row' }, ['Rank', RANK_LABELS[myFac.playerRank]]),
        h('div', { className: 'stat-row' }, ['Contribution', `${myFac.playerContribution}`]),
        h('div', { className: 'stat-row' }, ['Reputation / Power', `${myFac.playerReputation} / ${myFac.power}`]),
      ]),
    );

    // Active mission
    if (s.player.activeMission) {
      const m = s.player.activeMission;
      const turnIn = h('button', { className: 'btn btn-jade btn-sm spacer-top' }, ['Turn In Mission']);
      turnIn.addEventListener('click', () => engine.turnInSectMission());
      body.appendChild(
        h('div', { className: 'card', style: 'margin-bottom:10px;' }, [
          h('div', { className: 'card-title' }, [`Active Mission: ${m.title}`]),
          h('div', { className: 'muted' }, [m.description]),
          turnIn,
        ]),
      );
    } else if (s.availableMissions.length > 0) {
      const mGrid = h('div', { className: 'panel-grid', style: 'margin-bottom:10px;' });
      for (const m of s.availableMissions) {
        const ab = h('button', { className: 'btn btn-sm btn-jade spacer-top' }, ['Accept']);
        ab.addEventListener('click', () => engine.acceptSectMission(m.id));
        mGrid.appendChild(
          h('div', { className: 'card' }, [
            h('div', { className: 'card-title' }, [m.title]),
            h('div', { className: 'muted' }, [m.description]),
            h('div', { className: 'muted' }, [`Reward: ${m.rewardContribution} contrib, ${m.rewardStones} stones`]),
            ab,
          ]),
        );
      }
      body.appendChild(mGrid);
    }

    // Sect contribution exchange
    const exCard = h('div', { className: 'card', style: 'margin-bottom:12px;' }, [
      h('div', { className: 'card-title' }, ['Sect Treasury Exchange']),
      h('div', { className: 'row-flex spacer-top' }, [
        ...[
          { id: 'qi_pill_jade', label: 'Jade Qi Pill (60)', cost: 60 },
          { id: 'foundation_elixir', label: 'Foundation Elixir (160)', cost: 160 },
          { id: 'talisman_escape', label: 'Escape Talisman (55)', cost: 55 },
        ].map((x) => {
          const b = h('button', { className: 'btn btn-sm' }, [x.label]);
          b.addEventListener('click', () => engine.redeemSectItem(x.id, x.cost));
          return b;
        }),
      ]),
    ]);
    body.appendChild(exCard);
  } else {
    // Option to found your own sect!
    const nameIn = h('input', { type: 'text', placeholder: 'Name of your future sect...' });
    const foundBtn = h('button', { className: 'btn btn-gold btn-sm' }, ['Found Sect (Core Realm + 800 Stones)']);
    foundBtn.addEventListener('click', () => engine.createPlayerSect(nameIn.value));
    body.appendChild(
      h('div', { className: 'card', style: 'margin-bottom:12px;' }, [
        h('div', { className: 'card-title' }, ['Independent Cultivator']),
        h('div', { className: 'muted', style: 'margin-bottom:6px;' }, [
          'Join an existing sect for resources and protection, or reach Core Condensation to establish your own.',
        ]),
        h('div', { className: 'row-flex' }, [nameIn, foundBtn]),
      ]),
    );
  }

  const grid = h('div', { className: 'panel-grid' });
  for (const fac of Object.values(s.factions)) {
    const isMine = fac.id === myFid;
    const jBtn = h('button', { className: 'btn btn-sm btn-jade', disabled: !!myFid }, [
      isMine ? 'Member' : 'Join Sect',
    ]);
    jBtn.addEventListener('click', () => engine.joinSect(fac.id));
    grid.appendChild(
      h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, [fac.name]),
        h('div', { className: 'muted' }, [`${fac.alignment.toUpperCase()} · Power ${fac.power} · Rep ${fac.playerReputation}`]),
        h('div', { className: 'muted', style: 'margin-top:4px;' }, [`Paths: ${fac.primaryPaths.join(', ')}`]),
        h('div', { className: 'spacer-top' }, [jBtn]),
      ]),
    );
  }
  body.appendChild(grid);
  return body;
}

export function renderMarketCraftingPanel(engine: GameEngine, onClose: () => void): HTMLElement {
  const s = engine.currentState;
  let tab: 'market' | 'alchemy' | 'refine' = 'market';
  const body = h('div', { className: 'modal-body' });

  const draw = () => {
    body.innerHTML = '';
    const tabs = h('div', { className: 'tabs' });
    const mk = (id: 'market' | 'alchemy' | 'refine', label: string) => {
      const b = h('button', { className: `tab-btn ${tab === id ? 'active' : ''}` }, [label]);
      b.addEventListener('click', () => { tab = id; draw(); });
      return b;
    };
    tabs.append(mk('market', 'Regional Market & Auctions'), mk('alchemy', 'Alchemy Cauldron'), mk('refine', 'Refinement Forge'));
    body.appendChild(tabs);

    if (tab === 'market') {
      const topRow = h('div', { className: 'row-flex', style: 'margin-bottom:10px;justify-content:space-between;' }, [
        h('span', { className: 'muted' }, [`${REGION_MAP[s.player.region].name} · Stones: ${s.player.spiritStones}`]),
        (() => {
          const r = h('div', { className: 'row-flex' });
          const lead = h('button', { className: 'btn btn-sm' }, ['Buy Rumour (25)']);
          lead.addEventListener('click', () => engine.buyLead());
          const auc = h('button', { className: 'btn btn-gold btn-sm' }, ['Enter Grand Auction']);
          auc.addEventListener('click', () => { onClose(); engine.openAuction(); });
          r.append(lead, auc);
          return r;
        })(),
      ]);
      body.appendChild(topRow);

      const grid = h('div', { className: 'panel-grid' });
      for (const item of getMarketStock(s.player.region)) {
        const price = getRegionalPrice(item, s.player.region, 'buy');
        const buyBtn = h('button', { className: 'btn btn-jade btn-sm', disabled: s.player.spiritStones < price }, [
          `Buy (${price})`,
        ]);
        buyBtn.addEventListener('click', () => engine.buyItem(item.id, 1));
        grid.appendChild(
          h('div', { className: 'card' }, [
            h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
              h('div', { className: 'card-title' }, [item.name]),
              h('span', { className: `badge rarity-${item.rarity}` }, [item.rarity]),
            ]),
            h('div', { className: 'muted' }, [item.description]),
            h('div', { className: 'spacer-top' }, [buyBtn]),
          ]),
        );
      }
      body.appendChild(grid);
      return;
    }

    const kind = tab === 'alchemy' ? 'alchemy' : 'refinement';
    const list = RECIPES.filter((r) => r.kind === kind);
    const grid = h('div', { className: 'panel-grid' });
    for (const rec of list) {
      const check = canCraftRecipe(s, rec);
      const ingText = rec.ingredients
        .map((i) => `${i.qty}× ${getItemDef(i.itemId)?.name ?? i.itemId}`)
        .join(', ');
      const bSteady = h('button', { className: 'btn btn-jade btn-sm', disabled: !check.ok }, ['Steady']);
      bSteady.addEventListener('click', () => engine.craft(rec.id, 'steady'));
      const bHigh = h('button', { className: 'btn btn-gold btn-sm', disabled: !check.ok }, ['High Heat']);
      bHigh.addEventListener('click', () => engine.craft(rec.id, 'high'));

      grid.appendChild(
        h('div', { className: 'card' }, [
          h('div', { className: 'card-title' }, [rec.name]),
          h('div', { className: 'muted' }, [rec.description]),
          h('div', { className: 'muted', style: 'margin-top:4px;' }, [`Needs: ${ingText} · ${rec.stoneCost} stones`]),
          !check.ok
            ? h('div', { className: 'muted', style: 'color:var(--cinnabar);margin-top:3px;' }, [check.reason ?? 'Unavailable'])
            : h('div', { className: 'row-flex spacer-top' }, [bSteady, bHigh]),
        ]),
      );
    }
    body.appendChild(grid);
  };

  draw();
  return body;
}

export function renderJournalHistoryPanel(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const body = h('div', { className: 'modal-body' });

  body.appendChild(
    h('div', { className: 'card', style: 'margin-bottom:10px;' }, [
      h('div', { className: 'card-title' }, [`Collected Rumours & Leads (${s.rumours.length})`]),
      ...s.rumours.slice(0, 14).map((r) =>
        h('div', { className: 'stat-row', style: 'flex-direction:column;align-items:flex-start;' }, [
          h('strong', { style: 'color:var(--gold-bright);' }, [`${r.title} (${formatWorldDate(r.day)})`]),
          h('span', { className: 'muted' }, [r.text]),
        ]),
      ),
    ]),
  );

  body.appendChild(
    h('div', { className: 'card' }, [
      h('div', { className: 'card-title' }, [`World History Chronicle (${s.history.length})`]),
      ...s.history.slice(0, 40).map((entry) =>
        h('div', { className: 'stat-row', style: 'justify-content:flex-start;gap:10px;' }, [
          h('span', { className: 'muted', style: 'min-width:72px;' }, [`Y${Math.floor(entry.day / 360) + 1} D${(entry.day % 360) + 1}`]),
          h('span', {}, [entry.text]),
        ]),
      ),
    ]),
  );
  return body;
}

export function renderSaveSettingsPanel(engine: GameEngine, onReturnMenu: () => void): HTMLElement {
  const s = engine.currentState;
  const body = h('div', { className: 'modal-body' });
  const saves = listSaves();

  const slotCard = h('div', { className: 'card', style: 'margin-bottom:10px;' }, [
    h('div', { className: 'card-title' }, ['Manual Save Slots']),
    ...MANUAL_SLOTS.map((slot) => {
      const meta = saves.find((m) => m.slot === slot);
      const saveB = h('button', { className: 'btn btn-jade btn-sm' }, ['Save']);
      saveB.addEventListener('click', () => engine.saveSlot(slot));
      const loadB = h('button', { className: 'btn btn-sm', disabled: !meta }, ['Load']);
      loadB.addEventListener('click', () => engine.loadSlot(slot));
      const delB = h('button', { className: 'btn btn-danger btn-sm', disabled: !meta }, ['Del']);
      delB.addEventListener('click', () => { deleteSlot(slot); engine.events.emit('state:changed', s); });
      return h('div', { className: 'stat-row', style: 'align-items:center;' }, [
        meta ? `${slot.toUpperCase()}: ${meta.name} · Y${Math.floor(meta.day / 360) + 1}` : `${slot.toUpperCase()}: Empty`,
        h('div', { className: 'row-flex' }, [saveB, loadB, delB]),
      ]);
    }),
  ]);
  body.appendChild(slotCard);

  const exportBtn = h('button', { className: 'btn btn-gold btn-sm' }, ['Export Save JSON']);
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([exportSaveJson(s)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lotus-${s.player.name.replaceAll(' ', '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const textBtn = h('button', { className: 'btn btn-sm' }, [
    `Text Size: ${s.settings.textSize === 'large' ? 'Large' : 'Normal'}`,
  ]);
  textBtn.addEventListener('click', () => {
    s.settings.textSize = s.settings.textSize === 'large' ? 'normal' : 'large';
    document.body.classList.toggle('text-large', s.settings.textSize === 'large');
    engine.events.emit('state:changed', s);
  });

  const menuBtn = h('button', { className: 'btn btn-danger btn-sm' }, ['Return to Main Menu']);
  menuBtn.addEventListener('click', onReturnMenu);

  body.appendChild(
    h('div', { className: 'card' }, [
      h('div', { className: 'card-title' }, ['Data & Preferences']),
      h('div', { className: 'row-flex spacer-top' }, [exportBtn, textBtn, menuBtn]),
    ]),
  );
  return body;
}
