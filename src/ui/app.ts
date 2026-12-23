import type { GameEngine } from '../core/gameState';
import { formatWorldDate } from '../core/time';
import { formatRealmLabel } from '../data/realms';
import { REGION_MAP } from '../data/regions';
import type { WorldScene } from '../phaser/WorldScene';
import { getEstimatedNpcRealm } from '../systems/npcSim';
import { getOrGenerateTile } from '../systems/worldChunks';
import { renderAuctionModal, renderCombatModal, renderEncounterModal } from './actionModals';
import { renderActivitiesPanel, renderDelveModal } from './activitiesPanel';
import { renderCharacterPanel, renderCultivationPanel, renderInventoryPanel } from './characterPanels';
import { bar, h } from './helpers';
import { renderCharacterCreation, renderMainMenu } from './menuAndCreation';
import { renderPortraitSvg } from './portraitGen';
import { renderTutorialBanner } from './tutorial';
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
  | 'save';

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

    engine.events.on('state:changed', () => this.render());
    engine.events.on('encounter:opened', () => {
      this.activeModal = null;
      this.selectedNpcId = null;
      this.selectedPoiId = null;
      this.render();
    });
    engine.events.on('combat:opened', () => {
      this.activeModal = null;
      this.selectedNpcId = null;
      this.selectedPoiId = null;
      this.render();
    });
    engine.events.on('auction:opened', () => {
      this.activeModal = null;
      this.render();
    });
    engine.events.on('toast', ({ text, tone }) => this.pushToast(text, tone));

    this.bindWorldCallbacks();
    this.render();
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
          this.selectedPoiId = null;
          this.selectedNpcId = npcId;
          this.activeModal = null;
          this.render();
        },
        onSelectPoi: (poiId) => {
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
    this.activeModal = this.activeModal === id ? null : id;
    this.render();
  }

  private render(): void {
    this.root.innerHTML = '';

    if (this.mode === 'menu') {
      this.root.appendChild(
        renderMainMenu(
          this.engine,
          () => {
            this.mode = 'creation';
            this.render();
          },
          () => {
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
            this.mode = 'menu';
            this.render();
          },
          () => {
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

    // Top HUD with Custom Portrait
    const pWrap = h('div', { className: 'portrait-hud' });
    pWrap.innerHTML = renderPortraitSvg(p.portrait, {
      gender: p.gender,
      path: p.primaryPath,
      realm: p.realm,
      size: 40,
      className: 'portrait-svg',
    });

    const topHud = h('div', { className: 'hud-top' }, [
      h('div', { className: 'hud-group' }, [
        pWrap,
        h('div', {}, [
          h('div', { className: 'hud-name' }, [p.name]),
          h('div', { className: 'hud-meta' }, [
            `${formatRealmLabel(p.realm, p.substage)}${p.difficulty === 'unforgiving' ? ' · ☠' : ''}`,
          ]),
        ]),
        h('div', { className: 'mini-bars' }, [
          h('div', {}, [h('div', { className: 'bar-label' }, ['HP']), bar((p.hp / Math.max(1, p.maxHp)) * 100, 'bar-hp')]),
          h('div', {}, [h('div', { className: 'bar-label' }, ['Qi']), bar((p.qi / Math.max(1, p.maxQi)) * 100, 'bar-qi')]),
        ]),
      ]),
      h('div', { className: 'hud-group' }, [
        h('div', {}, [
          h('div', { className: 'hud-meta', style: 'color:var(--gold-bright);' }, [
            `${reg.name} · ${weather.replace('_', ' ')}`,
          ]),
          h('div', { className: 'hud-meta' }, [
            `${formatWorldDate(s.day)} · ◈ ${p.spiritStones}`,
          ]),
        ]),
      ]),
    ]);
    this.root.appendChild(topHud);

    // Bottom Thumb-Friendly Dock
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
      const btn = h('button', {
        className: `dock-btn ${d.primary ? 'primary' : ''} ${this.activeModal === d.id ? 'active' : ''}`,
      }, [
        h('span', { className: 'dock-glyph' }, [d.glyph]),
        h('span', {}, [d.label]),
      ]);
      btn.addEventListener('click', () => {
        if (d.id === 'explore') this.engine.exploreHere();
        else if (d.id === 'center') this.sceneRef()?.centerOnPlayer(true);
        else this.openModal(d.id);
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

    if (!this.activeModal && !s.activeCombat && !s.activeEncounter && !s.activeDelve && !s.activeAuction && !this.selectedNpcId && !this.selectedPoiId) {
      const ctxRow = h('div', { className: 'context-bar' }, [
        h('span', { className: 'ctx-loc' }, [
          `${currPoi ? currPoi.name : currTile.terrain.replace('_', ' ')} · Qi ×${currTile.qiDensity} · (${p.x},${p.y})`,
        ]),
      ]);
      const mkCtx = (label: string, fn: () => void, cls = 'btn btn-sm btn-jade') => {
        const b = h('button', { className: cls }, [label]);
        b.addEventListener('click', fn);
        return b;
      };
      if (currPoi?.hasMarket) ctxRow.appendChild(mkCtx('Market', () => this.openModal('market')));
      if (currPoi?.hasAuction) ctxRow.appendChild(mkCtx('Auction', () => this.engine.openAuction(), 'btn btn-sm btn-gold'));
      if (currPoi?.kind === 'ruins' || currPoi?.kind === 'secret_realm' || currPoi?.kind === 'temple') {
        ctxRow.appendChild(mkCtx('Delve Ruin', () => this.engine.activityStartDelve(), 'btn btn-sm btn-gold'));
      }
      if (currPoi?.kind === 'village' || currPoi?.kind === 'city') {
        ctxRow.appendChild(mkCtx('Inn Rest', () => this.engine.activityInnRest(), 'btn btn-sm'));
      }
      if (currPoi?.kind === 'sect_hq' && currPoi.factionId) {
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
    if (this.selectedNpcId && !s.activeCombat && !s.activeEncounter) {
      const npc = s.npcs.find((n) => n.id === this.selectedNpcId && n.alive);
      if (npc) {
        const closeNpc = () => { this.selectedNpcId = null; this.render(); };
        const pBox = h('div');
        pBox.innerHTML = renderPortraitSvg(npc.portrait, { gender: npc.gender, path: npc.path, realm: npc.realm, size: 68 });
        const rel = npc.relationships['player'];
        const hasBm = p.blackmailNpcIds.includes(npc.id);
        const isPois = p.poisonedNpcIds.includes(npc.id);
        const acts = h('div', { className: 'row-flex spacer-top' });
        const addA = (lbl: string, fn: () => void, cls = 'btn btn-sm') => {
          const b = h('button', { className: cls }, [lbl]);
          b.addEventListener('click', fn);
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
    if (this.selectedPoiId && !s.activeCombat && !s.activeEncounter) {
      const poi = s.pois.find((x) => x.id === this.selectedPoiId);
      if (poi) {
        const closePoi = () => { this.selectedPoiId = null; this.render(); };
        const btns = h('div', { className: 'row-flex spacer-top' });
        const mkP = (lbl: string, fn: () => void, cls = 'btn btn-jade btn-sm') => {
          const b = h('button', { className: cls }, [lbl]);
          b.addEventListener('click', () => { closePoi(); fn(); });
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

    // Interactive Tutorial Banner (non-blocking above dock)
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
      };
      const closeModal = () => {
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
      }
      backdrop.appendChild(panel);
      this.root.appendChild(backdrop);
    }
  }
}
