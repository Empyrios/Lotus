import type { GameEngine } from '../core/gameState';
import { formatAge, getRemainingLifespanYears } from '../core/time';
import { getItemDef } from '../data/items';
import { PATH_MAP } from '../data/paths';
import { formatRealmLabel, getRealmDef } from '../data/realms';
import { getTechniqueDef } from '../data/techniques';
import { BACKGROUND_MAP, CONSTITUTION_MAP, SPIRIT_ROOT_MAP, TITLE_MAP } from '../data/traits';
import { evaluateBreakthrough } from '../systems/cultivation';
import { getOrGenerateTile } from '../systems/worldChunks';
import { bar, h } from './helpers';
import { renderPortraitSvg } from './portraitGen';

export function renderCultivationPanel(engine: GameEngine, onClose: () => void): HTMLElement {
  const s = engine.currentState;
  const p = s.player;
  const stats = engine.getStats();
  const realm = getRealmDef(p.realm);
  const bt = evaluateBreakthrough(p);
  const tile = getOrGenerateTile(s, p.x, p.y);

  let mode: 'balanced' | 'push' | 'purify' = 'balanced';
  let tab: 'cultivate' | 'grotto' = 'cultivate';

  const body = h('div', { className: 'modal-body' });

  const draw = () => {
    body.innerHTML = '';
    const tabs = h('div', { className: 'tabs' });
    const t1 = h('button', { className: `tab-btn ${tab === 'cultivate' ? 'active' : ''}` }, ['Cultivation & Breakthrough']);
    t1.addEventListener('click', () => { tab = 'cultivate'; draw(); });
    const t2 = h('button', { className: `tab-btn ${tab === 'grotto' ? 'active' : ''}` }, [
      p.grotto.unlocked ? 'Inner Grotto (Immortal)' : 'Inner Grotto (Locked)',
    ]);
    t2.addEventListener('click', () => { tab = 'grotto'; draw(); });
    tabs.append(t1, t2);
    body.appendChild(tabs);

    if (tab === 'grotto') {
      const g = p.grotto;
      if (!g.unlocked) {
        body.appendChild(
          h('div', { className: 'card' }, [
            h('div', { className: 'card-title' }, ['Inner Grotto — Unopened']),
            h('p', { className: 'muted' }, [
              'Upon ascending to the Grotto Immortal realm, an inner pocket-world unfolds within your body. Manage spirit veins, herb plots, time dilation, and survive periodic Earthly Calamities.',
            ]),
          ]),
        );
        return;
      }
      body.appendChild(
        h('div', { className: 'panel-grid' }, [
          h('div', { className: 'card' }, [
            h('div', { className: 'card-title' }, [g.name]),
            h('div', { className: 'stat-row' }, ['Immortal Essence', `${g.immortalEssence}`]),
            h('div', { className: 'stat-row' }, ['Qi Density', `×${g.qiDensity.toFixed(2)}`]),
            h('div', { className: 'stat-row' }, ['Time Dilation', `${g.timeDilation}x`]),
            h('div', { className: 'stat-row' }, ['Stability', `${g.stability}%`]),
            h('div', { className: 'stat-row' }, ['Next Calamity', `${Math.ceil(g.daysUntilCalamity / 30)} months`]),
            (() => {
              const r = h('div', { className: 'row-flex spacer-top' });
              const slow = h('button', { className: 'btn btn-sm' }, ['Dilation -1x']);
              slow.addEventListener('click', () => engine.setGrottoDilation(g.timeDilation - 1));
              const fast = h('button', { className: 'btn btn-sm' }, ['Dilation +1x']);
              fast.addEventListener('click', () => engine.setGrottoDilation(g.timeDilation + 1));
              const cal = h('button', { className: 'btn btn-danger btn-sm' }, ['Face Calamity']);
              cal.addEventListener('click', () => { onClose(); engine.triggerGrottoCalamity(); });
              r.append(slow, fast, cal);
              return r;
            })(),
          ]),
          h('div', { className: 'card' }, [
            h('div', { className: 'card-title' }, ['Grotto Facilities']),
            ...(['spiritVeins', 'herbPlots', 'beastPens', 'formationLevel'] as const).map((k) => {
              const labels = {
                spiritVeins: 'Spirit Veins',
                herbPlots: 'Herb Plots',
                beastPens: 'Beast Pens',
                formationLevel: 'Calamity Formation',
              };
              const cost = 60 + g[k] * 45;
              const btn = h('button', { className: 'btn btn-jade btn-sm' }, [`Upgrade (${cost} Ess)`]);
              btn.addEventListener('click', () => engine.upgradeGrotto(k));
              return h('div', { className: 'stat-row', style: 'align-items:center;' }, [
                `${labels[k]} Lv.${g[k]}`,
                btn,
              ]);
            }),
          ]),
        ]),
      );
      if (g.productionLog.length > 0) {
        const logCard = h('div', { className: 'card spacer-top' }, [
          h('div', { className: 'card-title' }, ['Grotto Chronicle']),
          ...g.productionLog.slice(0, 6).map((l) => h('div', { className: 'muted' }, [l])),
        ]);
        body.appendChild(logCard);
      }
      return;
    }

    const overview = h('div', { className: 'panel-grid' }, [
      h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, [formatRealmLabel(p.realm, p.substage)]),
        h('div', { className: 'muted' }, [realm.description]),
        h('div', { className: 'stat-row spacer-top' }, ['Qi Progress', `${p.qiProgress.toFixed(1)}%`]),
        bar(p.qiProgress, 'bar-prog'),
        h('div', { className: 'stat-row spacer-top' }, ['Foundation Purity', `${p.foundation}%`]),
        h('div', { className: 'stat-row' }, ['Qi / Mind Stability', `${p.stability}%`]),
        h('div', { className: 'stat-row' }, ['Dao Insight', `${p.daoPoints.toFixed(1)}`]),
        h('div', { className: 'stat-row' }, ['Local Tile Qi', `×${(tile?.qiDensity ?? 1).toFixed(2)}`]),
        h('div', { className: 'stat-row' }, ['Cultivation Rate', `×${stats.cultivationMult}`]),
      ]),
      h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Breakthrough Gate']),
        h('div', { className: 'stat-row' }, ['Next Stage', bt.nextLabel]),
        h('div', { className: 'stat-row' }, ['Est. Success', `${Math.round(bt.successChance * 100)}%`]),
        bt.isMajor ? h('div', { className: 'stat-row' }, ['Spirit Stone Cost', `${bt.stoneCost}`]) : h('span'),
        bt.isMajor ? h('div', { className: 'stat-row' }, ['Dao Required', `${bt.daoRequired}`]) : h('span'),
        bt.isMajor && bt.catalystName ? h('div', { className: 'stat-row' }, ['Catalyst', bt.catalystName]) : h('span'),
        bt.requiresTribulation
          ? h('div', { className: 'muted', style: 'color:#eb896e;margin-top:6px;' }, [
              '⚠ Heavenly Tribulation will descend! Equip ward artifacts & pills first.',
            ])
          : h('span'),
        ...bt.reasons.map((r) => h('div', { className: 'muted', style: 'color:var(--cinnabar);margin-top:4px;' }, [r])),
        (() => {
          const btn = h('button', { className: 'btn btn-gold spacer-top', style: 'width:100%;', disabled: !bt.ready }, [
            bt.requiresTribulation ? 'Invoke Heavenly Tribulation' : 'Attempt Breakthrough',
          ]);
          btn.addEventListener('click', () => {
            const msg = engine.attemptBreakthrough();
            if (engine.currentState.activeCombat) onClose();
            else if (msg) draw();
          });
          return btn;
        })(),
      ]),
    ]);
    body.appendChild(overview);

    // Seclusion controls
    const secCard = h('div', { className: 'card spacer-top' }, [
      h('div', { className: 'card-title' }, ['Enter Seclusion']),
      h('p', { className: 'muted', style: 'margin:0 0 8px;' }, [
        'Advancing time strengthens you — while rivals, sects, and secret realms move forward without waiting.',
      ]),
      (() => {
        const modeRow = h('div', { className: 'row-flex', style: 'margin-bottom:10px;' });
        const modes: { id: 'balanced' | 'push' | 'purify'; label: string }[] = [
          { id: 'balanced', label: 'Balanced Flow' },
          { id: 'push', label: 'Force Qi (+48% speed, risk!)' },
          { id: 'purify', label: 'Purify Foundation (+Dao/Stability)' },
        ];
        for (const m of modes) {
          const b = h('button', { className: `tab-btn ${mode === m.id ? 'active' : ''}` }, [m.label]);
          b.addEventListener('click', () => { mode = m.id; draw(); });
          modeRow.appendChild(b);
        }
        return modeRow;
      })(),
      (() => {
        const durRow = h('div', { className: 'row-flex' });
        for (const opt of [
          { d: 1, label: '1 Day' },
          { d: 10, label: '10 Days' },
          { d: 30, label: '1 Month' },
          { d: 180, label: '6 Months' },
          { d: 360, label: '1 Year' },
        ]) {
          const b = h('button', { className: 'btn btn-jade btn-sm' }, [opt.label]);
          b.addEventListener('click', () => { engine.meditate(opt.d, mode); });
          durRow.appendChild(b);
        }
        return durRow;
      })(),
    ]);
    body.appendChild(secCard);

    // Path Mastery
    const pmCard = h('div', { className: 'card spacer-top' }, [
      h('div', { className: 'card-title' }, ['Dao Path Comprehension']),
      h('div', { className: 'panel-grid' },
        Object.entries(p.pathMastery)
          .filter(([, val]) => val > 0)
          .map(([pid, val]) => {
            const pdef = PATH_MAP[pid as keyof typeof PATH_MAP];
            return h('div', { className: 'stat-row' }, [
              `${pdef.glyph} ${pdef.name}${pid === p.primaryPath ? ' ★' : ''}`,
              `${val.toFixed(1)}`,
            ]);
          }),
      ),
    ]);
    body.appendChild(pmCard);
  };

  draw();
  return body;
}

export function renderCharacterPanel(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const p = s.player;
  const stats = engine.getStats();
  const root = SPIRIT_ROOT_MAP[p.spiritRootId];
  const cons = CONSTITUTION_MAP[p.constitutionId];
  const bg = BACKGROUND_MAP[p.backgroundId];

  const body = h('div', { className: 'modal-body' });

  const concealBtn = h('button', { className: 'btn btn-sm' }, [
    p.concealedRealm ? 'Unveil True Aura' : 'Conceal Aura',
  ]);
  concealBtn.addEventListener('click', () => engine.toggleConcealment());

  const pBox = h('div');
  pBox.innerHTML = renderPortraitSvg(p.portrait, { gender: p.gender, path: p.primaryPath, realm: p.realm, size: 78 });

  body.appendChild(
    h('div', { className: 'panel-grid' }, [
      h('div', { className: 'card' }, [
        h('div', { className: 'npc-header' }, [
          pBox,
          h('div', { style: 'flex:1;' }, [
            h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
              h('div', { className: 'card-title' }, [p.name]),
              concealBtn,
            ]),
            h('div', { className: 'muted' }, [`${p.difficulty.toUpperCase()} MODE`]),
          ]),
        ]),
        h('div', { className: 'stat-row' }, ['Realm', formatRealmLabel(p.realm, p.substage)]),
        h('div', { className: 'stat-row' }, ['Origin', bg?.name ?? p.backgroundId]),
        h('div', { className: 'stat-row' }, ['Spirit Root', root?.name ?? p.spiritRootId]),
        h('div', { className: 'stat-row' }, ['Constitution', cons?.name ?? p.constitutionId]),
        h('div', { className: 'stat-row' }, ['Age / Lifespan', `${formatAge(p.ageDays)} / ${p.maxLifespanYears}y (${getRemainingLifespanYears(p.ageDays, p.maxLifespanYears).toFixed(1)}y left)`]),
        h('div', { className: 'stat-row' }, ['Karma / Fame', `${p.karma} / ${p.fame}`]),
        h('div', { className: 'stat-row' }, ['Kills / Bounty', `${p.kills} / Tier ${p.bountyLevel}`]),
      ]),
      h('div', { className: 'card' }, [
        h('div', { className: 'card-title' }, ['Combat & Core Attributes']),
        h('div', { className: 'stat-row' }, ['HP / Qi / Soul', `${p.hp}/${stats.maxHp} · ${p.qi}/${stats.maxQi} · ${p.soul}/${stats.maxSoul}`]),
        h('div', { className: 'stat-row' }, ['ATK / DEF / SPD', `${stats.atk} / ${stats.def} / ${stats.speed}`]),
        h('div', { className: 'stat-row' }, ['Crit / Trib Resist', `${Math.round(stats.crit * 100)}% / ${Math.round(stats.tribulationResist * 100)}%`]),
        ...Object.entries(p.attributes).map(([k, v]) =>
          h('div', { className: 'stat-row' }, [k.charAt(0).toUpperCase() + k.slice(1), `${v}`]),
        ),
      ]),
    ]),
  );

  if (p.injuries.length > 0) {
    body.appendChild(
      h('div', { className: 'card spacer-top', style: 'border-color:var(--cinnabar);' }, [
        h('div', { className: 'card-title', style: 'color:#ef8e84;' }, ['Lasting Injuries']),
        ...p.injuries.map((inj) =>
          h('div', { className: 'stat-row' }, [`${inj.name} (${inj.daysToHeal}d left)`, inj.effectText]),
        ),
      ]),
    );
  }

  body.appendChild(
    h('div', { className: 'card spacer-top' }, [
      h('div', { className: 'card-title' }, ['Titles Earned']),
      h('div', { className: 'row-flex' }, p.titles.map((tid) => {
        const td = TITLE_MAP[tid];
        return h('span', { className: 'poi-pill' }, [td ? `${td.name} (${td.bonusText})` : tid]);
      })),
    ]),
  );

  body.appendChild(
    h('div', { className: 'card spacer-top' }, [
      h('div', { className: 'card-title' }, ['Personal Chronicle']),
      ...p.chronicle.slice(-10).reverse().map((c) => h('div', { className: 'muted', style: 'margin:2px 0;' }, [c])),
    ]),
  );

  return body;
}

export function renderInventoryPanel(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const p = s.player;
  let tab: 'bag' | 'techs' = 'bag';
  const body = h('div', { className: 'modal-body' });

  const draw = () => {
    body.innerHTML = '';
    const tabs = h('div', { className: 'tabs' });
    const t1 = h('button', { className: `tab-btn ${tab === 'bag' ? 'active' : ''}` }, [`Satchel & Gear (${p.inventory.length})`]);
    t1.addEventListener('click', () => { tab = 'bag'; draw(); });
    const t2 = h('button', { className: `tab-btn ${tab === 'techs' ? 'active' : ''}` }, [`Techniques (${p.knownTechniques.length})`]);
    t2.addEventListener('click', () => { tab = 'techs'; draw(); });
    tabs.append(t1, t2);
    body.appendChild(tabs);

    if (tab === 'techs') {
      body.appendChild(
        h('div', { className: 'muted', style: 'margin-bottom:8px;' }, [
          `Active Loadout: ${p.equippedTechniques.length}/6 · Passive Slots: ${p.passiveTechniques.length}/4`,
        ]),
      );
      const grid = h('div', { className: 'panel-grid' });
      for (const tid of p.knownTechniques) {
        const t = getTechniqueDef(tid);
        if (!t) continue;
        const equipped = t.kind === 'passive'
          ? p.passiveTechniques.includes(tid)
          : p.equippedTechniques.includes(tid);
        const btn = h('button', { className: `btn btn-sm ${equipped ? 'btn-jade' : ''}` }, [
          equipped ? 'Equipped (Remove)' : 'Equip',
        ]);
        btn.addEventListener('click', () => engine.toggleTechniqueSlot(tid));
        grid.appendChild(
          h('div', { className: 'card' }, [
            h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
              h('div', { className: 'card-title' }, [t.name]),
              h('span', { className: `badge rarity-${t.rarity}` }, [t.kind]),
            ]),
            h('div', { className: 'muted' }, [t.description]),
            h('div', { className: 'row-flex spacer-top', style: 'justify-content:space-between;' }, [
              h('span', { className: 'muted' }, [`${t.path.toUpperCase()} · ${t.qiCost} Qi`]),
              btn,
            ]),
          ]),
        );
      }
      body.appendChild(grid);
      return;
    }

    // Equipped summary
    const eqCard = h('div', { className: 'card', style: 'margin-bottom:10px;' }, [
      h('div', { className: 'card-title' }, ['Equipped Artifacts & Arms']),
      h('div', { className: 'panel-grid' },
        (['weapon', 'armor', 'robe', 'artifact', 'talisman'] as const).map((slot) => {
          const uid = p.equipment[slot];
          const inv = uid ? p.inventory.find((i) => i.uid === uid) : undefined;
          const def = inv ? getItemDef(inv.itemId) : undefined;
          return h('div', { className: 'stat-row' }, [
            slot.toUpperCase(),
            def ? `${def.name}${inv!.enhancement > 0 ? ` +${inv!.enhancement}` : ''}` : '—',
          ]);
        }),
      ),
    ]);
    body.appendChild(eqCard);

    if (p.inventory.length === 0) {
      body.appendChild(h('p', { className: 'muted' }, ['Your spirit pouch is empty.']));
      return;
    }

    const list = h('div', { className: 'panel-grid' });
    for (const inv of p.inventory) {
      const def = getItemDef(inv.itemId);
      if (!def) continue;
      const isEquipped = Object.values(p.equipment).includes(inv.uid);
      const card = h('div', { className: 'card' }, [
        h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
          h('div', { className: 'card-title' }, [
            inv.identified ? `${def.name}${inv.enhancement > 0 ? ` +${inv.enhancement}` : ''}` : 'Unidentified Relic',
          ]),
          h('span', { className: `badge rarity-${inv.identified ? def.rarity : 'mortal'}` }, [
            inv.identified ? def.rarity : '???',
          ]),
        ]),
        h('div', { className: 'muted' }, [
          inv.identified
            ? `${def.description} (Qty: ${inv.qty} · ${inv.quality})`
            : 'Requires appraisal to unveil hidden value and properties.',
        ]),
      ]);

      // Auto-compare equippable item stats vs currently equipped slot item
      if (inv.identified && def.slot && def.stats && !isEquipped) {
        const curUid = p.equipment[def.slot];
        const curInv = curUid ? p.inventory.find((i) => i.uid === curUid) : undefined;
        const curDef = curInv ? getItemDef(curInv.itemId) : undefined;
        const dRow = h('div', { className: 'row-flex', style: 'margin-top:5px;gap:6px;' });
        const keys = ['atk', 'def', 'hp', 'qi', 'speed'] as const;
        for (const k of keys) {
          const nv = Math.round((def.stats[k] ?? 0) * (1 + inv.enhancement * 0.12));
          const cv = curDef?.stats ? Math.round((curDef.stats[k] ?? 0) * (1 + (curInv?.enhancement ?? 0) * 0.12)) : 0;
          const diff = nv - cv;
          if (diff === 0) continue;
          dRow.appendChild(h('span', { className: diff > 0 ? 'stat-delta-up' : 'stat-delta-down' }, [
            `${k.toUpperCase()} ${diff > 0 ? `+${diff} ▲` : `${diff} ▼`}`,
          ]));
        }
        if (dRow.children.length > 0) card.appendChild(dRow);
      }

      const row = h('div', { className: 'row-flex spacer-top' });
      if (!inv.identified) {
        const appBtn = h('button', { className: 'btn btn-gold btn-sm' }, ['Appraise']);
        appBtn.addEventListener('click', () => engine.appraise(inv.uid));
        row.appendChild(appBtn);
      } else {
        if (def.slot || def.effect) {
          const useBtn = h('button', { className: 'btn btn-jade btn-sm' }, [
            def.slot ? (isEquipped ? 'Unequip' : 'Equip') : def.category === 'manual' ? 'Study' : 'Use',
          ]);
          useBtn.addEventListener('click', () => engine.useItem(inv.uid));
          row.appendChild(useBtn);
        }
        if (def.slot) {
          const enhBtn = h('button', { className: 'btn btn-sm' }, ['Refine +1']);
          enhBtn.addEventListener('click', () => engine.enhance(inv.uid));
          row.appendChild(enhBtn);
        }
      }
      if (!isEquipped) {
        const sellBtn = h('button', { className: 'btn btn-sm' }, ['Sell']);
        sellBtn.addEventListener('click', () => engine.sellItem(inv.uid, 1));
        row.appendChild(sellBtn);
      }
      card.appendChild(row);
      list.appendChild(card);
    }
    body.appendChild(list);
  };

  draw();
  return body;
}
