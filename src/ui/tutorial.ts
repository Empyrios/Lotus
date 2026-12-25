import type { GameEngine } from '../core/gameState';
import type { PlayerState } from '../core/types';
import { h } from './helpers';

interface TutorialStepDef {
  title: string;
  body: string;
  hint: string;
  highlightTab: string | null;
}

const TUTORIAL_STEPS: readonly TutorialStepDef[] = [
  {
    title: 'Prologue 1/5 · First Steps',
    body: 'Tap or click any nearby land tile (or press WASD) to walk. Every step moves world time forward.',
    hint: 'Unlocks: Activities',
    highlightTab: null,
  },
  {
    title: 'Prologue 2/5 · Seek Opportunity',
    body: 'Tap "Explore" (or press E) to search the land for beasts, herbs, and hidden encounters.',
    hint: 'Unlocks: World Map',
    highlightTab: 'explore',
  },
  {
    title: 'Prologue 3/5 · Gather First Breath',
    body: 'Open "Cultivate" (C) and meditate to absorb Qi. Watch Foundation & Stability—rushing invites Qi Deviation.',
    hint: 'Unlocks: NPCs Directory',
    highlightTab: 'cultivation',
  },
  {
    title: 'Prologue 4/5 · Arms & Manuals',
    body: 'Open "Bag & Arts" (B) to equip weapons, study manuals, appraise relics, and compare gear upgrades.',
    hint: 'Unlocks: Market & Sect',
    highlightTab: 'inventory',
  },
  {
    title: 'Prologue 5/5 · Outwit or Outlive',
    body: 'Meet cultivators in "NPCs", trade at "Market", or join a "Sect". Claim your starter gift and unlock all panels!',
    hint: 'Gift: +40◈, 2× Minor Qi Pill, 2× Healing Salve',
    highlightTab: 'npcs',
  },
];

export function getTutorialHighlightTab(player: PlayerState): string | null {
  if (player.tutorialDone || player.dead) return null;
  const idx = Math.min(TUTORIAL_STEPS.length - 1, Math.max(0, player.tutorialStep));
  return TUTORIAL_STEPS[idx]?.highlightTab ?? null;
}

export function renderTutorialBanner(engine: GameEngine): HTMLElement | null {
  const p = engine.currentState.player;
  if (p.tutorialDone || p.dead) return null;
  const idx = Math.min(TUTORIAL_STEPS.length - 1, Math.max(0, p.tutorialStep));
  const step = TUTORIAL_STEPS[idx]!;

  const nextBtn = h('button', { className: 'btn btn-gold btn-sm' }, [
    idx === TUTORIAL_STEPS.length - 1 ? 'Claim Gift & Unlock All' : 'Next',
  ]);
  nextBtn.addEventListener('click', () => engine.advanceTutorial());

  const skipBtn = h('button', { className: 'btn btn-sm' }, ['Skip & Unlock All']);
  skipBtn.addEventListener('click', () => engine.skipTutorial());

  return h('div', { className: 'tutorial-banner', role: 'region', 'aria-label': 'Guided Prologue' }, [
    h('div', { className: 'tutorial-header' }, [
      h('div', { className: 'tutorial-title' }, [step.title]),
      h('span', { className: 'badge rarity-spirit' }, [step.hint]),
    ]),
    h('div', { className: 'tutorial-body' }, [step.body]),
    h('div', { className: 'row-flex', style: 'justify-content:flex-end;margin-top:6px;' }, [skipBtn, nextBtn]),
  ]);
}
