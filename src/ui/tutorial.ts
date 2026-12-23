import type { GameEngine } from '../core/gameState';
import { h } from './helpers';

interface TutorialStepDef {
  title: string;
  body: string;
  hint: string;
}

const TUTORIAL_STEPS: readonly TutorialStepDef[] = [
  {
    title: 'Step 1/7 · Walk the Nine-Petal Continent',
    body: 'Click or tap any nearby green tile (or press WASD / Arrow keys) to move. Drag to pan; scroll or pinch to zoom. Every step consumes world days.',
    hint: 'Tip: Move once on the map, or click Next.',
  },
  {
    title: 'Step 2/7 · Explore & Seek Opportunities',
    body: 'Press "Explore" or open "Activities" in the bottom dock to hunt beasts, gather herbs, delve ancient ruins, study Dao paths, scheme, or enter arena duels.',
    hint: 'Tip: Try Explore once, or click Next.',
  },
  {
    title: 'Step 3/7 · Cultivation & Bottlenecks',
    body: 'Open "Cultivate" to meditate in seclusion. Watch Foundation Purity & Stability—rushing Qi risks Qi Deviation, and major realms summon Heavenly Tribulations!',
    hint: 'Tip: Meditate inside Cultivate, or click Next.',
  },
  {
    title: 'Step 4/7 · Satchel, Gear & Techniques',
    body: 'Open "Bag & Arts" to equip arms, study manuals, consume pills, enhance weapons (+1..+9), and appraise unidentified relics before selling or using them.',
    hint: 'Tip: Every pill & manual counts on Unforgiving mode.',
  },
  {
    title: 'Step 5/7 · A Living World Without Mercy',
    body: 'Check "Map" for Fast Travel & secret realm open cycles, and "NPCs" to track 72 persistent cultivators who grow stronger, die, and claim ruins before you.',
    hint: 'Tip: Higher Wisdom reveals concealed enemy realms.',
  },
  {
    title: 'Step 6/7 · Wealth, Schemes & Sects',
    body: 'Visit "Market" for regional supply/demand pricing, Grand Auctions, Alchemy & Forging. Join a "Sect" for protection & missions—or found your own at Core realm.',
    hint: 'Tip: Set a Formation Ambush in Activities before tough fights.',
  },
  {
    title: 'Step 7/7 · Ready to Defy Heaven',
    body: 'Survival is earned through preparation, pills, concealment, and knowing when to retreat. Claim your starter gift below and begin your climb toward Eternal Lotus!',
    hint: 'Reward: +40 spirit stones, 2× Dew-Drop Qi Pill, 2× Healing Salve.',
  },
];

export function renderTutorialBanner(engine: GameEngine): HTMLElement | null {
  const p = engine.currentState.player;
  if (p.tutorialDone || p.dead) return null;
  const idx = Math.min(TUTORIAL_STEPS.length - 1, Math.max(0, p.tutorialStep));
  const step = TUTORIAL_STEPS[idx]!;

  const nextBtn = h('button', { className: 'btn btn-gold btn-sm' }, [
    idx === TUTORIAL_STEPS.length - 1 ? 'Claim Gift & Finish' : 'Next',
  ]);
  nextBtn.addEventListener('click', () => engine.advanceTutorial());

  const skipBtn = h('button', { className: 'btn btn-sm' }, ['Skip Tutorial']);
  skipBtn.addEventListener('click', () => engine.skipTutorial());

  return h('div', { className: 'tutorial-banner', role: 'region', 'aria-label': 'Tutorial' }, [
    h('div', { className: 'tutorial-title' }, [step.title]),
    h('div', { className: 'tutorial-body' }, [step.body]),
    h('div', { className: 'row-flex', style: 'justify-content:space-between;margin-top:6px;' }, [
      h('span', { className: 'muted', style: 'font-size:0.78em;color:var(--jade-accent);' }, [step.hint]),
      h('div', { className: 'row-flex' }, [skipBtn, nextBtn]),
    ]),
  ]);
}
