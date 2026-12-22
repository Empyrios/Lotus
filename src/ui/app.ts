import type { GameEngine } from '../core/gameState';
import { formatWorldDate } from '../core/time';
import { formatRealmLabel } from '../data/realms';
import { REGION_MAP } from '../data/regions';
import type { WorldScene } from '../phaser/WorldScene';
import { renderAuctionModal, renderCombatModal, renderEncounterModal } from './actionModals';
import { renderCharacterPanel, renderCultivationPanel, renderInventoryPanel } from './characterPanels';
import { bar, h } from './helpers';
import { renderCharacterCreation, renderMainMenu } from './menuAndCreation';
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
  private toastContainer: HTMLElement;

  constructor(root: HTMLElement, engine: GameEngine, sceneRef: () => WorldScene | null) {
    this.root = root;
    this.engine = engine;
    this.sceneRef = sceneRef;
    this.toastContainer = h('div', { className: 'toast-container' });
    document.body.appendChild(this.toastContainer);

    engine.events.on('state:changed', () => this.render());
    engine.events.on('encounter:opened', () => {
      this.activeModal = null;
      this.render();
    });
    engine.events.on('combat:opened', () => {
      this.activeModal = null;
      this.render();
    });
    engine.events.on('auction:opened', () => {
      this.activeModal = null;
      this.render();
    });
    engine.events.on('toast', ({ text, tone }) => this.pushToast(text, tone));

    this.render();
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

    // Top HUD
    const topHud = h('div', { className: 'hud-top' }, [
      h('div', { className: 'hud-group' }, [
        h('div', {}, [
          h('div', { className: 'hud-name' }, [p.name]),
          h('div', { className: 'hud-meta' }, [formatRealmLabel(p.realm, p.substage)]),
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

    // Priority blocking overlays: Combat > Encounter > Auction > Standard Modal
    if (s.activeCombat) {
      this.root.appendChild(renderCombatModal(this.engine));
      return;
    }
    if (s.activeEncounter) {
      this.root.appendChild(renderEncounterModal(this.engine));
      return;
    }
    if (s.activeAuction) {
      this.root.appendChild(renderAuctionModal(this.engine));
      return;
    }

    if (this.activeModal) {
      const titles: Record<Exclude<ModalId, null>, string> = {
        cultivation: 'Cultivation & Inner Grotto',
        character: 'Character Chronicle',
        inventory: 'Satchel & Technique Library',
        map: 'Nine-Petal Continent Map',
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
