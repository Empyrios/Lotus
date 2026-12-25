import type { GameEngine } from '../core/gameState';
import { formatWorldDate } from '../core/time';
import { CHAPTER_TITLES } from '../data/goals';
import { formatRealmLabel } from '../data/realms';
import { REGION_MAP } from '../data/regions';
import type { WorldScene } from '../phaser/WorldScene';
import { evaluateBreakthrough } from '../systems/cultivation';
import { getActiveGoal, getGoalStatusList, getUnlockedDockTabs } from '../systems/goals';
import { getEstimatedNpcRealm } from '../systems/npcSim';
import { getOrGenerateTile } from '../systems/worldChunks';
import { renderAuctionModal, renderCombatModal, renderEncounterModal } from './actionModals';
import { renderActivitiesPanel, renderDelveModal } from './activitiesPanel';
import { audio } from './audio';
import { renderCharacterPanel, renderCultivationPanel, renderInventoryPanel } from './characterPanels';
import { bar, h } from './helpers';
import { renderCharacterCreation, renderMainMenu } from './menuAndCreation';
import { renderPortraitSvg } from './portraitGen';
import { getTutorialHighlightTab, renderTutorialBanner } from './tutorial';
import {
  renderJournalHistoryPanel,
  renderMarketCraftingPanel,
  renderNpcDirectoryPanel,
  renderSaveSettingsPanel,
  renderSectPanel,
  renderWorldMapPanel,
} from './worldPanels';

type ScreenMode = 'menu' | 'creation' | 'playing';
type ModalId =
  | null
  | 'cultivation'
  | 'activities'
  | 'character'
  | 'inventory'
  | 'map'
  | 'npcs'
  | 'sect'
  | 'market'
  | 'journal'
  | 'save'
  | 'goals';

export class LotusUI {
  private root: HTMLElement;
  private engine: GameEngine;
  private sceneRef: () => WorldScene | null;
  private mode: ScreenMode = 'menu';
  private activeModal: ModalId = null;
  private selectedNpcId: string | null = null;
  private selectedPoiId: string | null = null;
  private hoverEl: HTMLElement;
  private toastContainer: HTMLElement;

  constructor(root: HTMLElement, engine: GameEngine, sceneRef: () => WorldScene | null) {
    this.root = root;
    this.engine = engine;
    this.sceneRef = sceneRef;
    this.toastContainer = h('div', { className: 'toast-container' });
    document.body.appendChild(this.toastContainer);
    this.hoverEl = h('div', { className: 'hover-pill' });
    this.hoverEl.style.display = 'none';
    document.body.appendChild(this.hoverEl);

    engine.events.on('state:changed', (s) => {
      audio.setMuted(Boolean(s.settings.soundMuted));
      this.render();
    });
    engine.events.on('encounter:opened', () => {
      audio.play('pluck_good');
      this.activeModal = null;
      this.selectedNpcId = null;
      this.selectedPoiId = null;
      this.render();
    });
    engine.events.on('combat:opened', (c) => {
      audio.play(c.kind === 'tribulation' ? 'thunder' : 'slash');
      this.activeModal = null;
      this.selectedNpcId = null;
      this.selectedPoiId = null;
      this.render();
    });
    engine.events.on('auction:opened', () => {
      audio.play('pluck_good');
      this.activeModal = null;
      this.render();
    });
    engine.events.on('tab:unlocked', () => {
      audio.play('unlock');
    });
    engine.events.on('breakthrough:done', () => {
      audio.play('breakthrough');
    });
    engine.events.on('player:moved', () => {
      audio.play('step');
    });
    engine.events.on('toast', ({ text, tone }) => this.pushToast(text, tone));

    this.bindKeyboardShortcuts();
    this.bindWorldCallbacks();
    this.render();
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (ev) => {
      if (this.mode !== 'playing') return;
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const s = this.engine.state;
      if (!s || s.player.dead) return;

      // Combat hotkeys 1..6 trigger active equipped techniques
      if (s.activeCombat && s.activeCombat.result === 'ongoing') {
        if (ev.key >= '1' && ev.key <= '6') {
          const idx = Number(ev.key) - 1;
          const tid = s.activeCombat.player.techniques[idx];
          if (tid) {
            ev.preventDefault();
            this.engine.combatAction({ type: 'technique', techniqueId: tid });
          }
        } else if (ev.key === ' ') {
          ev.preventDefault();
          this.engine.combatAction({ type: 'strike' });
        }
        return;
      }

      if (s.activeEncounter || s.activeDelve || s.activeAuction) return;

      if (ev.key === 'Escape') {
        if (this.activeModal || this.selectedNpcId || this.selectedPoiId) {
          this.activeModal = null;
          this.selectedNpcId = null;
          this.selectedPoiId = null;
          this.render();
        }
        return;
      }

      const unlocked = getUnlockedDockTabs(s);
      const k = ev.key.toLowerCase();
      if ((k === 'e' || k === ' ') && !this.activeModal && !this.selectedNpcId && !this.selectedPoiId) {
        ev.preventDefault();
        audio.play('click');
        this.engine.exploreHere();
      } else if (k === 'c') {
        this.openModal('cultivation');
      } else if (k === 'b' || k === 'i') {
        this.openModal('inventory');
      } else if (k === 'm' && unlocked.has('map')) {
        this.openModal('map');
      } else if (k === 'a' && unlocked.has('activities')) {
        this.openModal('activities');
      } else if (k === 'g') {
        this.openModal('goals');
      }
    });
  }

  private bindWorldCallbacks(): void {
    const attach = () => {
      const sc = this.sceneRef();
      if (!sc) {
        setTimeout(attach, 100);
        return;
      }
      sc.setCallbacks({
        onSelectNpc: (npcId) => {
          audio.play('click');
          this.selectedPoiId = null;
          this.selectedNpcId = npcId;
          this.activeModal = null;
          this.render();
        },
        onSelectPoi: (poiId) => {
          audio.play('click');
          this.selectedNpcId = null;
          this.selectedPoiId = poiId;
          this.activeModal = null;
          this.render();
        },
        onHoverInfo: (text) => {
          if (!text || this.mode !== 'playing' || this.activeModal) {
            this.hoverEl.style.display = 'none';
            return;
          }
          this.hoverEl.textContent = text;
          this.hoverEl.style.display = 'block';
        },
      });
    };
    attach();
  }

  private pushToast(text: string, tone: 'info' | 'good' | 'warn' | 'danger'): void {
    const t = h('div', { className: `toast toast-${tone}` }, [text]);
    this.toastContainer.appendChild(t);
    while (this.toastContainer.children.length > 4) {
      this.toastContainer.firstChild?.remove();
    }
    setTimeout(() => t.remove(), 4200);
  }

  private openModal(id: ModalId): void {
    audio.play('click');
    const opening = this.activeModal !== id;
    this.activeModal = opening ? id : null;
    if (opening && id) {
      this.engine.notifyUiOpened(id);
    }
    this.render();
  }

  private renderGoalsPanel(): HTMLElement {
    const s = this.engine.currentState;
    const list = getGoalStatusList(s);
    const body = h('div', { className: 'modal-body' });
    body.appendChild(
      h('p', { className: 'muted', style: 'margin-top:0;' }, [
        'Optional Dao milestones to guide your ascent from mortal dust to immortality. Claim rewards as you complete them.',
      ]),
    );

    for (const ch of [1, 2, 3] as const) {
      const items = list.filter((x) => x.def.chapter === ch);
      body.appendChild(h('h4', { className: 'chapter-heading' }, [CHAPTER_TITLES[ch]]));
      const grid = h('div', { className: 'panel-grid' });
      for (const item of items) {
        const d = item.def;
        const canClaim = item.completed && !item.claimed;
        const btn = canClaim
          ? (() => {
              const b = h('button', { className: 'btn btn-gold btn-sm' }, ['Claim Reward']);
              b.addEventListener('click', () => {
                audio.play('unlock');
                this.engine.claimGoal(d.id);
              });
              return b;
            })()
          : h('span', { className: `badge ${item.claimed ? 'rarity-spirit' : 'rarity-mortal'}` }, [
              item.claimed ? 'Fulfilled' : 'Active',
            ]);
        grid.appendChild(
          h('div', { className: `card ${canClaim ? 'card-claimable' : ''}` }, [
            h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
              h('div', { className: 'card-title' }, [d.title]),
              btn,
            ]),
            h('div', { className: 'muted' }, [d.description]),
            !item.completed ? h('div', { className: 'muted', style: 'color:var(--jade-accent);margin-top:4px;font-size:0.8em;' }, [d.hint]) : h('span'),
            h('div', { className: 'muted', style: 'margin-top:5px;color:var(--gold-bright);font-size:0.8em;' }, [
              `Reward: +${d.rewardStones}◈ · +${d.rewardDao} Dao${d.rewardItemId ? ' · +Item' : ''}`,
            ]),
          ]),
        );
      }
      body.appendChild(grid);
    }
    return body;
  }

  private render(): void {
    this.root.innerHTML = '';

    if (this.mode === 'menu') {
      this.root.appendChild(
        renderMainMenu(
          this.engine,
          () => {
            audio.play('click');
            this.mode = 'creation';
            this.render();
          },
          () => {
            audio.play('pluck_good');
            this.mode = 'playing';
            this.sceneRef()?.centerOnPlayer(false);
            this.render();
          },
        ),
      );
      return;
    }

    if (this.mode === 'creation') {
      this.root.appendChild(
        renderCharacterCreation(
          this.engine,
          () => {
            audio.play('click');
            this.mode = 'menu';
            this.render();
          },
          () => {
            audio.play('unlock');
            this.mode = 'playing';
            this.sceneRef()?.centerOnPlayer(false);
            this.render();
          },
        ),
      );
      return;
    }

    const s = this.engine.state;
    if (!s) return;
    const p = s.player;
    const reg = REGION_MAP[p.region];
    const weather = s.weather[p.region];
    const bt = evaluateBreakthrough(p);
    const activeGoal = getActiveGoal(s);
    const unlockedTabs = getUnlockedDockTabs(s);
    const highlightTab = getTutorialHighlightTab(p);

    // Top HUD with Custom Portrait + Qi Progress Strip
    const pWrap = h('div', { className: 'portrait-hud' });
    pWrap.innerHTML = renderPortraitSvg(p.portrait, {
      gender: p.gender,
      path: p.primaryPath,
      realm: p.realm,
      size: 42,
      className: 'portrait-svg',
    });

    const muteBtn = h('button', {
      className: 'hud-icon-btn',
      title: s.settings.soundMuted ? 'Unmute Audio' : 'Mute Audio',
      'aria-label': s.settings.soundMuted ? 'Unmute Audio' : 'Mute Audio',
    }, [s.settings.soundMuted ? '✕' : '♪']);
    muteBtn.addEventListener('click', () => {
      s.settings.soundMuted = !s.settings.soundMuted;
      audio.setMuted(Boolean(s.settings.soundMuted));
      if (!s.settings.soundMuted) audio.play('click');
      this.render();
    });

    const goalsBtn = h('button', {
      className: `goal-pill ${activeGoal && activeGoal.claimableCount > 0 ? 'goal-claimable' : ''}`,
      title: 'View Dao Goals (G)',
    }, [
      activeGoal
        ? activeGoal.claimableCount > 0
          ? `★ Claim Goal (${activeGoal.claimableCount})`
          : `✦ ${activeGoal.def.title}`
        : '✦ Dao Goals',
    ]);
    goalsBtn.addEventListener('click', () => this.openModal('goals'));

    const topHud = h('div', { className: 'hud-top' }, [
      h('div', { className: 'hud-group' }, [
        pWrap,
        h('div', {}, [
          h('div', { className: 'hud-name' }, [p.name]),
          h('div', { className: 'hud-meta' }, [
            `${formatRealmLabel(p.realm, p.substage)}${p.difficulty === 'unforgiving' ? ' · ☠' : ''}`,
          ]),
          h('div', { className: 'hud-qi-strip', title: `Breakthrough Qi: ${Math.round(p.qiProgress)}%` }, [
            bar(p.qiProgress, 'bar-prog'),
            h('span', { className: bt.ready ? 'bt-ready-tag' : 'bar-label' }, [
              bt.ready ? '★ READY' : `${Math.round(p.qiProgress)}%`,
            ]),
          ]),
        ]),
        h('div', { className: 'mini-bars' }, [
          h('div', {}, [h('div', { className: 'bar-label' }, ['HP']), bar((p.hp / Math.max(1, p.maxHp)) * 100, 'bar-hp')]),
          h('div', {}, [h('div', { className: 'bar-label' }, ['Qi']), bar((p.qi / Math.max(1, p.maxQi)) * 100, 'bar-qi')]),
        ]),
      ]),
      h('div', { className: 'hud-right-stack' }, [
        h('div', { className: 'hud-group' }, [
          h('div', {}, [
            h('div', { className: 'hud-meta', style: 'color:var(--gold-bright);' }, [
              `${reg.name} · ${weather.replace('_', ' ')}`,
            ]),
            h('div', { className: 'hud-meta' }, [
              `${formatWorldDate(s.day)} · ◈ ${p.spiritStones}`,
            ]),
          ]),
          muteBtn,
        ]),
        goalsBtn,
      ]),
    ]);
    this.root.appendChild(topHud);

    // Progressive Thumb-Friendly Dock (only renders unlocked panels!)
    const dockButtons: { id: ModalId | 'explore' | 'center'; glyph: string; label: string; primary?: boolean }[] = [
      { id: 'explore', glyph: '探', label: 'Explore', primary: true },
      { id: 'activities', glyph: '歷', label: 'Activities', primary: true },
      { id: 'cultivation', glyph: '蓮', label: 'Cultivate', primary: true },
      { id: 'inventory', glyph: '囊', label: 'Bag & Arts' },
      { id: 'character', glyph: '身', label: 'Self' },
      { id: 'map', glyph: '圖', label: 'Map' },
      { id: 'npcs', glyph: '友', label: 'NPCs' },
      { id: 'sect', glyph: '宗', label: 'Sect' },
      { id: 'market', glyph: '市', label: 'Market' },
      { id: 'journal', glyph: '史', label: 'History' },
      { id: 'center', glyph: '◎', label: 'Center' },
      { id: 'save', glyph: '印', label: 'Save' },
    ];

    const dockRow = h('div', { className: 'dock-row' });
    for (const d of dockButtons) {
      if (!d.id || !unlockedTabs.has(d.id)) continue;
      const isHighlight = highlightTab === d.id && !this.activeModal;
      const btBadge = d.id === 'cultivation' && bt.ready;
      const btn = h('button', {
        className: `dock-btn ${d.primary ? 'primary' : ''} ${this.activeModal === d.id ? 'active' : ''} ${isHighlight || btBadge ? 'dock-highlight' : ''}`,
      }, [
        h('span', { className: 'dock-glyph' }, [d.glyph]),
        h('span', {}, [d.label]),
      ]);
      btn.addEventListener('click', () => {
        if (d.id === 'explore') {
          audio.play('click');
          this.engine.exploreHere();
        } else if (d.id === 'center') {
          audio.play('click');
          this.sceneRef()?.centerOnPlayer(true);
        } else {
          this.openModal(d.id);
        }
      });
      dockRow.appendChild(btn);
    }
    this.root.appendChild(h('div', { className: 'hud-bottom' }, [dockRow]));

    // Dao Fall / Game Over overlay
    if (p.dead) {
      const ov = h('div', { className: 'fullscreen-overlay' });
      const gc = h('div', { className: 'menu-card', style: 'border-color:var(--cinnabar);' }, [
        h('div', { className: 'menu-emblem', style: 'color:var(--cinnabar);font-size:40px;' }, ['DAO FALL']),
        h('p', { className: 'menu-tagline' }, [
          p.deathReason ?? 'Your soul scattered across the Nine-Petal Continent.',
        ]),
        h('div', { className: 'muted', style: 'margin-bottom:14px;' }, [
          `${p.name} · ${formatRealmLabel(p.realm, p.substage)} · Kills: ${p.kills} · ${formatWorldDate(s.day)}`,
        ]),
      ]);
      const ret = h('button', { className: 'btn btn-gold' }, ['Return to Main Menu']);
      ret.addEventListener('click', () => {
        audio.play('click');
        this.activeModal = null;
        this.mode = 'menu';
        this.render();
      });
      gc.appendChild(ret);
      ov.appendChild(gc);
      this.root.appendChild(ov);
      return;
    }

    // Priority blocking overlays: Combat > Encounter > Delve > Auction > Standard Modal
    if (s.activeCombat) {
      this.root.appendChild(renderCombatModal(this.engine));
      return;
    }
    if (s.activeEncounter) {
      this.root.appendChild(renderEncounterModal(this.engine));
      return;
    }
    if (s.activeDelve) {
      this.root.appendChild(renderDelveModal(this.engine));
      return;
    }
    if (s.activeAuction) {
      this.root.appendChild(renderAuctionModal(this.engine));
      return;
    }

    // Interactive In-World Context Strip right above dock
    const currTile = getOrGenerateTile(s, p.x, p.y);
    const currPoi = currTile.poiId ? s.pois.find((x) => x.id === currTile.poiId) : undefined;
    const nearbyNpc = s.npcs.find((n) => n.alive && Math.hypot(n.x - p.x, n.y - p.y) <= 4);

    if (!this.activeModal && !this.selectedNpcId && !this.selectedPoiId) {
      const ctxRow = h('div', { className: 'context-bar' }, [
        h('span', { className: 'ctx-loc' }, [
          `${currPoi ? currPoi.name : currTile.terrain.replace('_', ' ')} · Qi ×${currTile.qiDensity} · (${p.x},${p.y})`,
        ]),
      ]);
      const mkCtx = (label: string, fn: () => void, cls = 'btn btn-sm btn-jade') => {
        const b = h('button', { className: cls }, [label]);
        b.addEventListener('click', () => { audio.play('click'); fn(); });
        return b;
      };
      if (currPoi?.hasMarket && unlockedTabs.has('market')) ctxRow.appendChild(mkCtx('Market', () => this.openModal('market')));
      if (currPoi?.hasAuction && unlockedTabs.has('market')) ctxRow.appendChild(mkCtx('Auction', () => this.engine.openAuction(), 'btn btn-sm btn-gold'));
      if (currPoi?.kind === 'ruins' || currPoi?.kind === 'secret_realm' || currPoi?.kind === 'temple') {
        ctxRow.appendChild(mkCtx('Delve Ruin', () => this.engine.activityStartDelve(), 'btn btn-sm btn-gold'));
      }
      if (currPoi?.kind === 'village' || currPoi?.kind === 'city') {
        ctxRow.appendChild(mkCtx('Inn Rest', () => this.engine.activityInnRest(), 'btn btn-sm'));
      }
      if (currPoi?.kind === 'sect_hq' && currPoi.factionId && unlockedTabs.has('sect')) {
        ctxRow.appendChild(mkCtx('Sect Hall', () => this.openModal('sect'), 'btn btn-sm'));
      }
      ctxRow.appendChild(mkCtx('Harvest', () => this.engine.activityGather(), 'btn btn-sm'));
      if (nearbyNpc) {
        ctxRow.appendChild(
          mkCtx(`NPC: ${nearbyNpc.name.split(' ')[0]}`, () => {
            this.selectedNpcId = nearbyNpc.id;
            this.render();
          }, 'btn btn-sm btn-gold'),
        );
      }
      this.root.appendChild(ctxRow);
    }

    // In-World NPC Direct Interaction Popup
    if (this.selectedNpcId) {
      const npc = s.npcs.find((n) => n.id === this.selectedNpcId && n.alive);
      if (npc) {
        const closeNpc = () => { this.selectedNpcId = null; this.render(); };
        const pBox = h('div');
        pBox.innerHTML = renderPortraitSvg(npc.portrait, { gender: npc.gender, path: npc.path, alignment: npc.alignment, realm: npc.realm, size: 68 });
        const rel = npc.relationships['player'];
        const hasBm = p.blackmailNpcIds.includes(npc.id);
        const isPois = p.poisonedNpcIds.includes(npc.id);
        const acts = h('div', { className: 'row-flex spacer-top' });
        const addA = (lbl: string, fn: () => void, cls = 'btn btn-sm') => {
          const b = h('button', { className: cls }, [lbl]);
          b.addEventListener('click', () => { audio.play('click'); fn(); });
          acts.appendChild(b);
        };
        addA('Talk', () => this.engine.interactNpc(npc.id, 'talk'));
        addA('Gift 30', () => this.engine.interactNpc(npc.id, 'gift'));
        addA('Investigate', () => this.engine.schemeInvestigate(npc.id), 'btn btn-jade btn-sm');
        addA(isPois ? 'Poisoned ✓' : 'Poison Tea', () => this.engine.schemePoison(npc.id), 'btn btn-gold btn-sm');
        if (hasBm) addA('Blackmail!', () => this.engine.schemeBlackmail(npc.id), 'btn btn-danger btn-sm');
        addA('Frame (30)', () => { this.engine.schemeFrame(npc.id); closeNpc(); }, 'btn btn-gold btn-sm');
        addA('Spar', () => { closeNpc(); this.engine.interactNpc(npc.id, 'spar'); }, 'btn btn-jade btn-sm');
        addA('Ambush!', () => { closeNpc(); this.engine.interactNpc(npc.id, 'ambush'); }, 'btn btn-danger btn-sm');

        const bd = h('div', { className: 'modal-backdrop' });
        bd.addEventListener('click', (ev) => { if (ev.target === bd) closeNpc(); });
        const panel = h('div', { className: 'modal-panel', style: 'max-width:480px;' }, [
          h('div', { className: 'modal-header' }, [
            h('h3', { className: 'modal-title' }, [`${npc.name} · ${npc.title}`]),
            (() => { const x = h('button', { className: 'btn btn-sm' }, ['Close']); x.addEventListener('click', closeNpc); return x; })(),
          ]),
          h('div', { className: 'modal-body' }, [
            h('div', { className: 'npc-header' }, [
              pBox,
              h('div', {}, [
                h('div', { className: 'muted' }, [getEstimatedNpcRealm(npc, p.attributes.wisdom)]),
                h('div', { className: 'muted' }, [`Path: ${npc.path.toUpperCase()} · ${npc.alignment.toUpperCase()}`]),
                h('div', { className: 'muted' }, [`Affinity: ${rel?.affinity ?? 0} · Grudge: ${rel?.grudge ?? 0} · ${npc.spiritStones} stones`]),
              ]),
            ]),
            acts,
          ]),
        ]);
        bd.appendChild(panel);
        this.root.appendChild(bd);
      } else {
        this.selectedNpcId = null;
      }
    }

    // In-World POI Direct Interaction Popup
    if (this.selectedPoiId) {
      const poi = s.pois.find((x) => x.id === this.selectedPoiId);
      if (poi) {
        const closePoi = () => { this.selectedPoiId = null; this.render(); };
        const btns = h('div', { className: 'row-flex spacer-top' });
        const mkP = (lbl: string, fn: () => void, cls = 'btn btn-jade btn-sm') => {
          const b = h('button', { className: cls }, [lbl]);
          b.addEventListener('click', () => { audio.play('click'); closePoi(); fn(); });
          btns.appendChild(b);
        };
        if (poi.hasMarket) mkP('Open Market', () => this.openModal('market'));
        if (poi.hasAuction) mkP('Grand Auction', () => this.engine.openAuction(), 'btn btn-gold btn-sm');
        if (poi.kind === 'sect_hq') mkP('Enter Sect Hall', () => this.openModal('sect'));
        if (poi.kind === 'village' || poi.kind === 'city') mkP('Rest at Inn', () => this.engine.activityInnRest(), 'btn btn-sm');
        mkP('Delve / Enter Vault', () => this.engine.activityStartDelve(), 'btn btn-gold btn-sm');
        mkP('Harvest Nearby', () => this.engine.activityGather(), 'btn btn-sm');

        const bd = h('div', { className: 'modal-backdrop' });
        bd.addEventListener('click', (ev) => { if (ev.target === bd) closePoi(); });
        bd.appendChild(h('div', { className: 'modal-panel', style: 'max-width:440px;' }, [
          h('div', { className: 'modal-header' }, [
            h('h3', { className: 'modal-title' }, [poi.name]),
            (() => { const x = h('button', { className: 'btn btn-sm' }, ['Close']); x.addEventListener('click', closePoi); return x; })(),
          ]),
          h('div', { className: 'modal-body' }, [
            h('div', { className: 'muted' }, [`${REGION_MAP[poi.region].name} · Danger ${poi.dangerLevel} · Qi +${poi.qiBonus}`]),
            h('p', { style: 'margin:8px 0;' }, [poi.description]),
            btns,
          ]),
        ]));
        this.root.appendChild(bd);
      } else {
        this.selectedPoiId = null;
      }
    }

    // Compact Interactive Prologue Banner (non-blocking above Context Bar)
    if (!this.activeModal && !this.selectedNpcId && !this.selectedPoiId) {
      const tut = renderTutorialBanner(this.engine);
      if (tut) this.root.appendChild(tut);
    }

    if (this.activeModal) {
      const titles: Record<Exclude<ModalId, null>, string> = {
        cultivation: 'Cultivation & Inner Grotto',
        activities: 'Activities, Expeditions & Schemes',
        character: 'Character Chronicle',
        inventory: 'Satchel & Technique Library',
        map: 'Nine-Petal Infinite Continent',
        npcs: 'Persistent Cultivators',
        sect: 'Sects & Regional Politics',
        market: 'Market, Alchemy & Refinement',
        journal: 'Rumours & World History',
        save: 'Save & Preferences',
        goals: 'Dao Goals & Milestones',
      };
      const closeModal = () => {
        audio.play('click');
        this.activeModal = null;
        this.render();
      };
      const backdrop = h('div', { className: 'modal-backdrop' });
      backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop) closeModal();
      });

      const panel = h('div', { className: 'modal-panel' });
      const closeBtn = h('button', { className: 'btn btn-sm' }, ['Close']);
      closeBtn.addEventListener('click', closeModal);
      panel.appendChild(
        h('div', { className: 'modal-header' }, [
          h('h3', { className: 'modal-title' }, [titles[this.activeModal]]),
          closeBtn,
        ]),
      );

      switch (this.activeModal) {
        case 'cultivation':
          panel.appendChild(renderCultivationPanel(this.engine, closeModal));
          break;
        case 'activities':
          panel.appendChild(renderActivitiesPanel(this.engine, closeModal));
          break;
        case 'character':
          panel.appendChild(renderCharacterPanel(this.engine));
          break;
        case 'inventory':
          panel.appendChild(renderInventoryPanel(this.engine));
          break;
        case 'map':
          panel.appendChild(renderWorldMapPanel(this.engine, closeModal));
          break;
        case 'npcs':
          panel.appendChild(renderNpcDirectoryPanel(this.engine, closeModal));
          break;
        case 'sect':
          panel.appendChild(renderSectPanel(this.engine));
          break;
        case 'market':
          panel.appendChild(renderMarketCraftingPanel(this.engine, closeModal));
          break;
        case 'journal':
          panel.appendChild(renderJournalHistoryPanel(this.engine));
          break;
        case 'save':
          panel.appendChild(
            renderSaveSettingsPanel(this.engine, () => {
              this.activeModal = null;
              this.mode = 'menu';
              this.render();
            }),
          );
          break;
        case 'goals':
          panel.appendChild(this.renderGoalsPanel());
          break;
      }
      backdrop.appendChild(panel);
      this.root.appendChild(backdrop);
    }
  }
}
