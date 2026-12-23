import type { GameEngine } from '../core/gameState';
import type { PathId } from '../core/types';
import { getItemDef } from '../data/items';
import { PATHS } from '../data/paths';
import { getRealmDef } from '../data/realms';
import { h } from './helpers';

export function renderActivitiesPanel(engine: GameEngine, onClose: () => void): HTMLElement {
  const s = engine.currentState;
  const p = s.player;
  let tab: 'wild' | 'study' | 'schemes' = 'wild';
  const body = h('div', { className: 'modal-body' });

  const draw = () => {
    body.innerHTML = '';
    const tabs = h('div', { className: 'tabs' });
    const mkTab = (id: 'wild' | 'study' | 'schemes', label: string) => {
      const b = h('button', { className: `tab-btn ${tab === id ? 'active' : ''}` }, [label]);
      b.addEventListener('click', () => { tab = id; draw(); });
      return b;
    };
    tabs.append(
      mkTab('wild', 'Hunt, Gather & Delve'),
      mkTab('study', 'Arena, Dao Study & Body'),
      mkTab('schemes', 'Schemes & Inn'),
    );
    body.appendChild(tabs);

    if (tab === 'wild') {
      const grid = h('div', { className: 'panel-grid' });

      // Gather & Mine
      const gatherBtn = h('button', { className: 'btn btn-jade btn-sm spacer-top' }, ['Harvest Here (4d)']);
      gatherBtn.addEventListener('click', () => {
        const r = engine.activityGather();
        if (r.combatStarted) onClose();
      });
      grid.appendChild(h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Gather Herbs & Mine Ore']),
        h('div', { className: 'muted' }, ['Harvest regional materials and herbs. Unforgiving wilderness carries ambush risk!']),
        gatherBtn,
      ]));

      // Multi-depth Ruin Delve
      const delveBtn = h('button', { className: 'btn btn-gold btn-sm spacer-top' }, ['Enter Ruin / Vault Delve']);
      delveBtn.addEventListener('click', () => {
        engine.activityStartDelve();
        onClose();
      });
      grid.appendChild(h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Ancient Ruin Expedition']),
        h('div', { className: 'muted' }, ['Descend chamber by chamber in a push-your-luck expedition: traps, guardians, and rare unidentified relics.']),
        delveBtn,
      ]));

      // Hunt Board (4 danger tiers)
      const huntCard = h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Hunt & Bounty Trails']),
        h('div', { className: 'muted' }, ['Track beasts or rogue cultivators scaled around your realm.']),
        (() => {
          const row = h('div', { className: 'row-flex spacer-top' });
          (['Low', 'Even', 'Hard', 'Deadly'] as const).forEach((lbl, idx) => {
            const b = h('button', { className: `btn btn-sm ${idx >= 2 ? 'btn-danger' : ''}` }, [`${lbl} Hunt`]);
            b.addEventListener('click', () => {
              engine.activityHunt(idx as 0 | 1 | 2 | 3);
              onClose();
            });
            row.appendChild(b);
          });
          return row;
        })(),
      ]);
      grid.appendChild(huntCard);

      body.appendChild(grid);
      return;
    }

    if (tab === 'study') {
      const grid = h('div', { className: 'panel-grid' });

      // Arena Pit
      const arenaCard = h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Underground Arena Pit']),
        h('div', { className: 'muted' }, ['Risk spirit stones in fierce human/demonic duels for spoils, fame, and Dao insight.']),
        (() => {
          const row = h('div', { className: 'row-flex spacer-top' });
          for (const wager of [40, 120, 300]) {
            const b = h('button', { className: 'btn btn-gold btn-sm', disabled: p.spiritStones < wager }, [`Wager ${wager}`]);
            b.addEventListener('click', () => {
              const r = engine.activityArena(wager);
              if (r.combatStarted) onClose();
            });
            row.appendChild(b);
          }
          return row;
        })(),
      ]);
      grid.appendChild(arenaCard);

      // Body Tempering
      const temperBtn = h('button', { className: 'btn btn-danger btn-sm spacer-top' }, ['Endure Drill (-25% HP, 14d)']);
      temperBtn.addEventListener('click', () => engine.activityBodyTemper());
      grid.appendChild(h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Iron-Bone Tempering Drill']),
        h('div', { className: 'muted' }, ['Torture flesh and bone beneath weighted iron for permanent Strength or Endurance gains.']),
        temperBtn,
      ]));

      // Dao Study across all 16 paths
      const pathSel = h('select', {}, PATHS.map((pa) =>
        h('option', { value: pa.id, selected: pa.id === p.primaryPath }, [`${pa.glyph} ${pa.name} (${(p.pathMastery[pa.id] ?? 0).toFixed(1)})`]),
      )) as HTMLSelectElement;
      const studyBtn = h('button', { className: 'btn btn-jade btn-sm spacer-top' }, ['Study Dao Path (20d)']);
      studyBtn.addEventListener('click', () => engine.activityStudyPath(pathSel.value as PathId));
      grid.appendChild(h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Dao Scripture Study']),
        h('div', { className: 'muted', style: 'margin-bottom:6px;' }, ['Comprehend any of the 16 paths. Reaching 20.0 unlocks a secondary path!']),
        pathSel,
        studyBtn,
      ]));

      body.appendChild(grid);
      return;
    }

    // Schemes & Inn tab
    const innFee = 25 + getRealmDef(p.realm).index * 20;
    const grid = h('div', { className: 'panel-grid' });

    const innBtn = h('button', { className: 'btn btn-jade btn-sm spacer-top', disabled: p.spiritStones < innFee }, [`Rest & Mend (${innFee} Stones, 10d)`]);
    innBtn.addEventListener('click', () => engine.activityInnRest());
    grid.appendChild(h('div', { className: 'card' }, [
      h('div', { className: 'card-title' }, ['Warded Inn Sanctuary']),
      h('div', { className: 'muted' }, ['Recover full HP/Qi/Soul, stabilize mind (+22), and mend 1 lasting injury.']),
      innBtn,
    ]));

    const mkScheme = (title: string, desc: string, label: string, act: 'ambush_prep' | 'false_rumour' | 'scout_rivals' | 'extort', cls = 'btn btn-gold btn-sm spacer-top') => {
      const b = h('button', { className: cls }, [label]);
      b.addEventListener('click', () => {
        const r = engine.activityScheme(act);
        if (r.combatStarted) onClose();
      });
      return h('div', { className: 'card' }, [h('div', { className: 'card-title' }, [title]), h('div', { className: 'muted' }, [desc]), b]);
    };

    const dollBtn = h('button', { className: 'btn btn-gold btn-sm spacer-top', disabled: p.spiritStones < 450 }, ['Weave Straw Puppet (450 Stones)']);
    dollBtn.addEventListener('click', () => engine.schemeCraftDoll());
    const coreBtn = h('button', { className: 'btn btn-danger btn-sm spacer-top' }, ['Consume Blood-Core Shard']);
    coreBtn.addEventListener('click', () => engine.schemeExtractBloodCore());

    grid.append(
      mkScheme(
        'Formation Ambush Prep',
        p.ambushBonusNextCombat ? 'ACTIVE: Ready for next combat!' : 'Conceal stakes (35 stones) so your next duel starts with +Intent and enemy Armor-Break.',
        'Lay Ambush Stakes (35)',
        'ambush_prep',
      ),
      h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Soul-Substitute Straw Puppet']),
        h('div', { className: 'muted' }, ['Essential insurance on Unforgiving mode: shatters to teleport you out alive on fatal defeat.']),
        dollBtn,
      ]),
      h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Forbidden Blood-Core Extraction']),
        h('div', { className: 'muted' }, ['Consume a Blood-Core Shard for +36% Qi progress at the cost of Foundation, Stability, and Bounty!']),
        coreBtn,
      ]),
      mkScheme('Scout Local Rivals', 'Unmask concealed cultivators roaming this region (6d).', 'Scout Region (Free)', 'scout_rivals', 'btn btn-jade btn-sm spacer-top'),
      mkScheme('Spread False Rumours', 'Bribe whispers (20 stones) to sabotage rival sect morale and raise infamy.', 'Plant Rumour (20)', 'false_rumour'),
      mkScheme('Extort Smugglers', 'Ruthlessly shake down roadside traders for spirit stones (high risk & karma loss).', 'Extort (4d)', 'extort', 'btn btn-danger btn-sm spacer-top'),
    );

    body.appendChild(grid);
  };

  draw();
  return body;
}

export function renderDelveModal(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const d = s.activeDelve!;
  const backdrop = h('div', { className: 'modal-backdrop' });
  const panel = h('div', { className: 'modal-panel', style: 'max-width:600px;' });

  panel.appendChild(
    h('div', { className: 'modal-header' }, [
      h('h3', { className: 'modal-title' }, [`Expedition: ${d.poiName}`]),
      h('span', { className: 'badge rarity-heaven' }, [`Depth ${d.depth}/${d.maxDepth}`]),
    ]),
  );

  const body = h('div', { className: 'modal-body' });
  body.appendChild(h('div', { className: 'scene-banner scene-banner-encounter' }));
  body.appendChild(
    h('div', { className: 'card' }, [
      h('div', { className: 'stat-row' }, ['Danger Level', `${d.dangerLevel}`]),
      h('div', { className: 'stat-row' }, ['Stones Secured', `${d.stonesFound}`]),
      h('div', { className: 'stat-row' }, [
        'Relics in Pack',
        d.lootBag.length > 0
          ? d.lootBag.map((i) => i.unidentified ? 'Unidentified Relic' : (getItemDef(i.itemId)?.name ?? i.itemId)).join(', ')
          : 'None yet',
      ]),
    ]),
  );

  const log = h('div', { className: 'combat-log spacer-top' });
  for (const line of d.log.slice(0, 12)) {
    log.appendChild(h('div', { className: 'log-entry log-info' }, [line]));
  }
  body.appendChild(log);

  const row = h('div', { className: 'row-flex spacer-top', style: 'justify-content:space-between;' });
  const pushBtn = h('button', { className: 'btn btn-danger', disabled: d.depth >= d.maxDepth }, [
    d.depth >= d.maxDepth ? 'Bottom Vault Reached' : 'Push Deeper (Risk!)',
  ]);
  pushBtn.addEventListener('click', () => engine.activityDelvePush());
  const exitBtn = h('button', { className: 'btn btn-gold' }, ['Extract Alive With Loot']);
  exitBtn.addEventListener('click', () => engine.activityDelveExtract());
  row.append(pushBtn, exitBtn);
  body.appendChild(row);

  panel.appendChild(body);
  backdrop.appendChild(panel);
  return backdrop;
}
