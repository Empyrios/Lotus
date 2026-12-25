import type { GameEngine } from '../core/gameState';
import { ENCOUNTER_MAP } from '../data/encounters';
import { getItemDef } from '../data/items';
import { getPathMultiplier } from '../data/paths';
import { formatRealmLabel } from '../data/realms';
import { getTechniqueDef } from '../data/techniques';
import { checkChoiceRequirements } from '../systems/encounters';
import { audio } from './audio';
import { bar, esc, h } from './helpers';
import { renderEnemyPortraitHtml, renderPortraitSvg } from './portraitGen';

// Track combat HP deltas across renders to spawn floating damage/heal popups & shake hits
let lastCombatId: string | null = null;
let lastPlayerHp = 0;
let lastEnemyHp = 0;
let lastTurnSeen = 0;

export function renderEncounterModal(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const active = s.activeEncounter!;
  const def = ENCOUNTER_MAP[active.encounterId];

  const backdrop = h('div', { className: 'modal-backdrop' });
  const panel = h('div', { className: 'modal-panel', style: 'max-width:640px;' });
  panel.appendChild(
    h('div', { className: 'modal-header' }, [
      h('h3', { className: 'modal-title' }, [active.title]),
      def ? h('span', { className: `badge rarity-${def.rarity}` }, [def.category]) : h('span'),
    ]),
  );

  const body = h('div', { className: 'modal-body' });
  body.appendChild(h('div', { className: 'scene-banner scene-banner-encounter' }));

  if (active.resolvedOutcome) {
    body.appendChild(
      h('p', { style: 'font-family:var(--font-serif);font-size:1.05em;line-height:1.55;' }, [
        active.resolvedOutcome.narrative,
      ]),
    );
    const done = h('button', { className: 'btn btn-gold spacer-top' }, ['Continue Journey']);
    done.addEventListener('click', () => { audio.play('click'); engine.closeEncounter(); });
    body.appendChild(done);
  } else {
    if (active.involvedNpcId) {
      const npc = s.npcs.find((n) => n.id === active.involvedNpcId);
      if (npc) {
        const pv = h('div');
        pv.innerHTML = renderPortraitSvg(npc.portrait, { gender: npc.gender, path: npc.path, alignment: npc.alignment, realm: npc.realm, size: 54 });
        body.appendChild(
          h('div', { className: 'card npc-header', style: 'margin-bottom:10px;border-color:var(--gold);' }, [
            pv,
            h('div', {}, [
              h('strong', {}, [`Encountered: ${npc.name} (${npc.title})`]),
              h('div', { className: 'muted' }, [
                `${npc.isConcealed ? 'Concealed Aura' : formatRealmLabel(npc.realm, npc.substage)} · Path: ${npc.path}`,
              ]),
            ]),
          ]),
        );
      }
    }

    body.appendChild(
      h('p', { style: 'font-family:var(--font-serif);font-size:1.05em;line-height:1.55;margin-top:0;' }, [
        active.text,
      ]),
    );

    const list = h('div', { className: 'menu-actions spacer-top' });
    for (const ch of def?.choices ?? []) {
      const check = checkChoiceRequirements(s, ch);
      const btn = h('button', {
        className: 'btn choice-btn',
        style: 'text-align:left;padding:10px 12px;',
        disabled: !check.ok,
      });
      const badges: string[] = [];
      if (!check.ok) {
        badges.push(`<span class="choice-tag tag-locked">Locked: ${esc(check.hint ?? 'Req')}</span>`);
      } else {
        if (ch.attrCheck) {
          const pct = Math.round((ch.successChance ?? 0.5) * 100);
          badges.push(`<span class="choice-tag tag-check">${esc(ch.attrCheck.toUpperCase())} ${pct}%</span>`);
        }
        if (ch.req?.minStones && ch.req.minStones > 0) {
          badges.push(`<span class="choice-tag tag-cost">Req ${ch.req.minStones}◈</span>`);
        }
        if (ch.outcomes[0]?.triggerCombatEnemyId || ch.outcomes[0]?.triggerNpcCombat) {
          badges.push(`<span class="choice-tag tag-locked">⚔ Clash</span>`);
        }
      }
      btn.innerHTML = `<div class="choice-btn-row"><span>${esc(ch.label)}</span><span class="row-flex" style="gap:4px;">${badges.join('')}</span></div>`;
      btn.addEventListener('click', () => { audio.play('click'); engine.chooseEncounterOption(ch.id); });
      list.appendChild(btn);
    }
    body.appendChild(list);
  }

  panel.appendChild(body);
  backdrop.appendChild(panel);
  return backdrop;
}

export function renderCombatModal(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const c = s.activeCombat!;
  const p = c.player;
  const e = c.enemy;

  // Detect HP deltas & play crisp combat SFX on turn advance
  let playerDelta = 0;
  let enemyDelta = 0;
  let turnChanged = false;
  if (lastCombatId !== c.id) {
    lastCombatId = c.id;
    lastPlayerHp = p.hp;
    lastEnemyHp = e.hp;
    lastTurnSeen = c.turn;
  } else if (c.turn !== lastTurnSeen || p.hp !== lastPlayerHp || e.hp !== lastEnemyHp) {
    playerDelta = p.hp - lastPlayerHp;
    enemyDelta = e.hp - lastEnemyHp;
    turnChanged = true;
    lastPlayerHp = p.hp;
    lastEnemyHp = e.hp;
    lastTurnSeen = c.turn;
    const latest = c.log[c.log.length - 1];
    if (latest?.tone === 'crit') audio.play('crit');
    else if (c.kind === 'tribulation' && playerDelta < 0) audio.play('thunder');
    else if (playerDelta > 0) audio.play('heal');
    else if (enemyDelta < 0 || playerDelta < 0) audio.play('slash');
    else audio.play('defend');
  }

  // Classify intent visually for smarter tactical play
  const intentRaw = e.intent ?? 'Strike';
  const isGuardIntent = /guard|shield|ward|defend|veil|mist/i.test(intentRaw);
  const intentClass = isGuardIntent ? 'intent-guard' : 'intent-attack';
  const intentLabel = isGuardIntent ? `🛡 ${intentRaw}` : `⚔ ${intentRaw}`;

  const backdrop = h('div', { className: 'modal-backdrop' });
  const panel = h('div', { className: `modal-panel ${turnChanged && (playerDelta < -p.maxHp * 0.14 || enemyDelta < -e.maxHp * 0.25) ? 'shake-hit' : ''}` });
  panel.appendChild(
    h('div', { className: 'modal-header' }, [
      h('h3', { className: 'modal-title' }, [
        c.kind === 'tribulation'
          ? `Heavenly Tribulation · Wave ${c.tribulationWave}/${c.tribulationTotalWaves}`
          : `Turn ${c.turn} · ${c.kind === 'spar' ? 'Friendly Spar' : 'Life-and-Death Clash'}`,
      ]),
      h('span', { className: `intent-badge ${intentClass}` }, [`Foe: ${intentLabel}`]),
    ]),
  );

  const body = h('div', { className: 'modal-body' });
  const arenaBg = c.kind === 'tribulation' || e.isBoss ? 'combat-bg-tribulation' : 'combat-bg-wild';
  const arena = h('div', { className: `combat-arena ${arenaBg}` });

  const renderUnit = (u: typeof p, isPlayer: boolean, deltaHp: number) => {
    const unitCls = `combat-unit ${deltaHp < 0 ? 'shake-hit' : ''} ${deltaHp < -u.maxHp * 0.22 ? 'flash-crit' : ''}`;
    const unit = h('div', { className: unitCls });
    if (deltaHp !== 0) {
      const pop = h('div', { className: `float-dmg ${deltaHp > 0 ? 'float-heal' : 'float-hurt'}` }, [
        deltaHp > 0 ? `+${deltaHp}` : `${deltaHp}`,
      ]);
      unit.appendChild(pop);
    }

    const realmTxt = !isPlayer && u.concealed && !u.scoutedByPlayer
      ? 'Concealed Realm (?)'
      : formatRealmLabel(u.realm, u.substage);
    const npcObj = !isPlayer && u.npcId ? s.npcs.find((n) => n.id === u.npcId) : undefined;
    const pDiv = h('div');
    if (isPlayer) {
      pDiv.innerHTML = renderPortraitSvg(s.player.portrait, { gender: s.player.gender, path: u.path, realm: u.realm, size: 62 });
    } else if (npcObj) {
      pDiv.innerHTML = renderPortraitSvg(npcObj.portrait, { gender: npcObj.gender, path: u.path, alignment: npcObj.alignment, realm: u.realm, size: 62 });
    } else {
      pDiv.innerHTML = renderEnemyPortraitHtml(c.kind === 'tribulation' ? 'tribulation' : 'beast', u.path, u.realm, 62);
    }
    unit.appendChild(
      h('div', { className: 'npc-header' }, [
        pDiv,
        h('div', { style: 'flex:1;' }, [
          h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
            h('strong', { style: `color:${isPlayer ? 'var(--jade-accent)' : '#ef8d82'}` }, [u.name]),
            h('span', { className: 'muted' }, [realmTxt]),
          ]),
          h('div', { className: 'muted' }, [`Path: ${u.path.toUpperCase()} · ATK ${u.atk} · DEF ${u.def}`]),
        ]),
      ]),
    );

    const mkBar = (label: string, val: number, max: number, cls: string) =>
      h('div', { className: 'row-flex', style: 'justify-content:space-between;margin:3px 0;' }, [
        h('span', { className: 'bar-label' }, [`${label} ${val}/${max}`]),
        bar((val / Math.max(1, max)) * 100, cls),
      ]);
    unit.appendChild(mkBar('HP', u.hp, u.maxHp, 'bar-hp'));
    unit.appendChild(mkBar('Qi', u.qi, u.maxQi, 'bar-qi'));
    unit.appendChild(mkBar('Soul', u.soul, u.maxSoul, 'bar-soul'));

    if (u.summon) {
      unit.appendChild(h('div', { className: 'muted', style: 'color:var(--gold-bright);margin-top:4px;' }, [
        `Summon: ${u.summon.name} (${u.summon.turns}t)`,
      ]));
    }
    if (u.statuses.length > 0) {
      const srow = h('div', { className: 'row-flex', style: 'margin-top:5px;' });
      for (const st of u.statuses) {
        srow.appendChild(h('span', { className: 'badge rarity-immortal' }, [`${st.id} ${st.turns}t`]));
      }
      unit.appendChild(srow);
    }
    return unit;
  };

  arena.appendChild(renderUnit(p, true, playerDelta));
  arena.appendChild(renderUnit(e, false, enemyDelta));
  body.appendChild(arena);

  // Combat log
  const logEl = h('div', { className: 'combat-log' });
  for (const entry of c.log.slice(-14)) {
    logEl.appendChild(
      h('div', { className: `log-entry log-${entry.tone}` }, [`[T${entry.turn}] ${entry.text}`]),
    );
  }
  body.appendChild(logEl);
  requestAnimationFrame(() => { logEl.scrollTop = logEl.scrollHeight; });

  if (c.result !== 'ongoing') {
    const resCard = h('div', { className: 'card', style: 'border-color:var(--gold);' }, [
      h('div', { className: 'card-title' }, [
        c.result === 'victory' ? '★ Victory!' : c.result === 'escaped' ? 'Escaped Safely' : 'Defeated',
      ]),
      ...(c.rewardsSummary ?? []).map((r) => h('div', { className: 'muted' }, [r])),
    ]);
    const close = h('button', { className: 'btn btn-gold spacer-top' }, ['Return to World']);
    close.addEventListener('click', () => {
      audio.play(c.result === 'victory' ? 'pluck_good' : 'click');
      lastCombatId = null;
      engine.closeCombat();
    });
    resCard.appendChild(close);
    body.appendChild(resCard);
  } else {
    const tGrid = h('div', { className: 'tech-grid' });
    const strikeBtn = h('button', { className: 'btn btn-gold' }, ['[Space] Plain Strike (0 Qi)']);
    strikeBtn.addEventListener('click', () => engine.combatAction({ type: 'strike' }));
    tGrid.appendChild(strikeBtn);

    const defBtn = h('button', { className: 'btn btn-jade' }, ['Guard (+14% Qi)']);
    defBtn.addEventListener('click', () => engine.combatAction({ type: 'defend' }));
    tGrid.appendChild(defBtn);

    p.techniques.forEach((tid, idx) => {
      const t = getTechniqueDef(tid);
      if (!t || t.kind === 'passive') return;
      const cd = p.cooldowns[tid] ?? 0;
      const disabled = cd > 0 || p.qi < t.qiCost;
      const mult = getPathMultiplier(t.path, e.path);
      const isCounter = t.kind === 'attack' && mult > 1.05;
      const kindTag = t.kind === 'attack' || t.kind === 'control' || t.kind === 'forbidden'
        ? `×${t.power.toFixed(1)}`
        : t.kind.toUpperCase();
      const b = h('button', { className: `btn btn-sm tech-btn ${isCounter ? 'tech-counter' : ''}`, disabled });
      b.innerHTML = `<div class="tech-btn-top"><span class="hotkey-badge">${idx + 1}</span><strong>${esc(t.name)}</strong></div><div class="muted">${esc(kindTag)} · ${t.qiCost} Qi${cd > 0 ? ` · CD ${cd}` : ''}${isCounter ? ' <span class="counter-badge">COUNTER!</span>' : ''}</div>`;
      b.addEventListener('click', () => engine.combatAction({ type: 'technique', techniqueId: tid }));
      tGrid.appendChild(b);
    });
    body.appendChild(tGrid);

    const utilRow = h('div', { className: 'row-flex spacer-top' });
    const consumables = s.player.inventory.filter((i) => {
      const d = getItemDef(i.itemId);
      return d && (d.category === 'pill' || d.category === 'talisman') && d.effect && (d.effect.healHp || d.effect.healQi || d.effect.cureStatus || d.effect.escapeBoost);
    }).slice(0, 4);

    for (const inv of consumables) {
      const d = getItemDef(inv.itemId)!;
      const cb = h('button', { className: 'btn btn-sm' }, [`Use ${d.name} (${inv.qty})`]);
      cb.addEventListener('click', () => engine.combatAction({ type: 'item', uid: inv.uid }));
      utilRow.appendChild(cb);
    }

    const flee = h('button', { className: 'btn btn-danger btn-sm' }, ['Attempt Escape']);
    flee.disabled = c.kind === 'tribulation';
    flee.addEventListener('click', () => engine.combatAction({ type: 'escape' }));
    utilRow.appendChild(flee);

    if (c.surrenderAvailable) {
      const forfeit = h('button', { className: 'btn btn-sm' }, ['Beg & Forfeit (60% Stones)']);
      forfeit.addEventListener('click', () => engine.combatAction({ type: 'forfeit' }));
      utilRow.appendChild(forfeit);
    }
    body.appendChild(utilRow);
  }

  panel.appendChild(body);
  backdrop.appendChild(panel);
  return backdrop;
}

export function renderAuctionModal(engine: GameEngine): HTMLElement {
  const s = engine.currentState;
  const auc = s.activeAuction!;
  const lot = auc.lots[auc.lotIndex];
  const def = lot ? getItemDef(lot.itemId) : undefined;

  const backdrop = h('div', { className: 'modal-backdrop' });
  const panel = h('div', { className: 'modal-panel', style: 'max-width:600px;' });
  panel.appendChild(
    h('div', { className: 'modal-header' }, [
      h('h3', { className: 'modal-title' }, [`Grand Auction · ${auc.poiName}`]),
      (() => {
        const x = h('button', { className: 'btn btn-sm' }, ['Close']);
        x.addEventListener('click', () => {
          audio.play('click');
          s.activeAuction = null;
          engine.events.emit('state:changed', s);
        });
        return x;
      })(),
    ]),
  );

  const body = h('div', { className: 'modal-body' });
  if (auc.active && lot && def) {
    body.appendChild(
      h('div', { className: 'card' }, [
        h('div', { className: 'muted' }, [`Lot ${auc.lotIndex + 1} of ${auc.lots.length}`]),
        h('div', { className: 'card-title' }, [`${def.name} [${def.rarity.toUpperCase()}]`]),
        h('div', { className: 'muted' }, [def.description]),
        h('div', { className: 'spacer-top' }, [
          `High Bid: ${lot.currentBid} stones (${lot.highestBidderName}) · Your Stones: ${s.player.spiritStones}`,
        ]),
        (() => {
          const row = h('div', { className: 'row-flex spacer-top' });
          for (const mult of [1.1, 1.25]) {
            const bidVal = Math.max(lot.currentBid + 15, Math.round(lot.currentBid * mult));
            const b = h('button', { className: 'btn btn-gold btn-sm', disabled: s.player.spiritStones < bidVal }, [
              `Bid ${bidVal}`,
            ]);
            b.addEventListener('click', () => { audio.play('click'); engine.bidAuction(bidVal); });
            row.appendChild(b);
          }
          const pass = h('button', { className: 'btn btn-jade btn-sm' }, ['Strike Gavel / Next Lot']);
          pass.addEventListener('click', () => { audio.play('pluck_good'); engine.nextAuctionLot(); });
          row.appendChild(pass);
          return row;
        })(),
      ]),
    );
  } else {
    body.appendChild(h('p', {}, ['All lots have been hammered closed.']));
  }

  const log = h('div', { className: 'combat-log spacer-top' });
  for (const line of auc.log.slice(0, 12)) {
    log.appendChild(h('div', { className: 'log-entry log-info' }, [line]));
  }
  body.appendChild(log);
  panel.appendChild(body);
  backdrop.appendChild(panel);
  return backdrop;
}
