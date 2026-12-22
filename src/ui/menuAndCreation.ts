import type { GameEngine } from '../core/gameState';
import { AUTOSAVE_SLOT, importSaveJson, listSaves } from '../core/save';
import { formatWorldDate } from '../core/time';
import type { PathId } from '../core/types';
import { PATHS } from '../data/paths';
import { formatRealmLabel } from '../data/realms';
import { BACKGROUNDS, CONSTITUTIONS, SPIRIT_ROOTS } from '../data/traits';
import { esc, h } from './helpers';

export function renderMainMenu(
  engine: GameEngine,
  onStartCreation: () => void,
  onEnteredWorld: () => void,
): HTMLElement {
  const saves = listSaves();
  const hasAutosave = saves.some((s) => s.slot === AUTOSAVE_SLOT);

  const card = h('div', { className: 'menu-card' }, [
    h('div', { className: 'menu-emblem' }, ['LOTUS']),
    h('div', { className: 'menu-subtitle' }, ['Nine-Petal Continent']),
    h('p', { className: 'menu-tagline' }, [
      'Begin as dust in a merciless cultivation world. Outscheme rivals, temper your foundation, survive Heaven’s tribulations, and carve an Immortal Grotto of your own.',
    ]),
  ]);

  const actions = h('div', { className: 'menu-actions' });

  const newBtn = h('button', { className: 'btn btn-gold' }, ['Begin New Cultivation Journey']);
  newBtn.addEventListener('click', onStartCreation);
  actions.appendChild(newBtn);

  if (hasAutosave) {
    const autoMeta = saves.find((s) => s.slot === AUTOSAVE_SLOT)!;
    const contBtn = h('button', { className: 'btn btn-jade' }, [
      `Continue · ${autoMeta.name} (${formatRealmLabel(autoMeta.realm, autoMeta.substage)})`,
    ]);
    contBtn.addEventListener('click', () => {
      if (engine.loadSlot(AUTOSAVE_SLOT)) onEnteredWorld();
    });
    actions.appendChild(contBtn);
  }

  for (const meta of saves.filter((s) => s.slot !== AUTOSAVE_SLOT).slice(0, 3)) {
    const b = h('button', { className: 'btn' }, [
      `Load ${meta.slot.toUpperCase()}: ${meta.name} · ${formatWorldDate(meta.day)}`,
    ]);
    b.addEventListener('click', () => {
      if (engine.loadSlot(meta.slot)) onEnteredWorld();
    });
    actions.appendChild(b);
  }

  // Import save JSON
  const importBtn = h('button', { className: 'btn btn-sm' }, ['Import Save File (JSON)']);
  const fileInput = h('input', { type: 'file', accept: '.json' });
  fileInput.style.display = 'none';
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    try {
      const txt = await f.text();
      const state = importSaveJson(txt);
      engine.loadStateDirect(state);
      onEnteredWorld();
    } catch (e) {
      alert(`Failed to import save: ${(e as Error).message}`);
    }
  });
  importBtn.addEventListener('click', () => fileInput.click());
  actions.appendChild(importBtn);
  actions.appendChild(fileInput);

  card.appendChild(actions);
  return h('div', { className: 'fullscreen-overlay' }, [card]);
}

export function renderCharacterCreation(
  engine: GameEngine,
  onCancel: () => void,
  onCreated: () => void,
): HTMLElement {
  let name = 'Shen Yuan';
  let gender: 'male' | 'female' = 'male';
  let backgroundId = BACKGROUNDS[0]!.id;
  let spiritRootId = SPIRIT_ROOTS[2]!.id;
  let constitutionId = CONSTITUTIONS[0]!.id;
  let primaryPath: PathId = BACKGROUNDS[0]!.preferredPath;
  let seedLabel = `LOTUS-${Math.floor(1000 + Math.random() * 9000)}`;

  const wrap = h('div', { className: 'fullscreen-overlay' });
  const card = h('div', { className: 'creation-card' });

  const rerender = () => {
    card.innerHTML = '';
    card.appendChild(
      h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
        h('h2', { className: 'modal-title', style: 'font-size:1.4em;' }, ['Forge Your Mortal Vessel']),
        (() => {
          const back = h('button', { className: 'btn btn-sm' }, ['Back']);
          back.addEventListener('click', onCancel);
          return back;
        })(),
      ]),
    );

    // Top row inputs
    const row = h('div', { className: 'creation-grid' });
    const nameInput = h('input', { type: 'text', value: name, placeholder: 'Daoist Name' });
    nameInput.addEventListener('input', () => { name = nameInput.value; });
    row.appendChild(h('div', {}, [h('label', { className: 'field-label' }, ['Name']), nameInput]));

    const genderSel = h('select', {}, [
      h('option', { value: 'male', selected: gender === 'male' }, ['Male']),
      h('option', { value: 'female', selected: gender === 'female' }, ['Female']),
    ]);
    genderSel.addEventListener('change', () => { gender = genderSel.value as 'male' | 'female'; });
    row.appendChild(h('div', {}, [h('label', { className: 'field-label' }, ['Form']), genderSel]));

    const seedInput = h('input', { type: 'text', value: seedLabel });
    seedInput.addEventListener('input', () => { seedLabel = seedInput.value; });
    row.appendChild(h('div', {}, [h('label', { className: 'field-label' }, ['World Seed']), seedInput]));
    card.appendChild(row);

    // Randomize button
    const rollRow = h('div', { className: 'row-flex spacer-top' });
    const rollBtn = h('button', { className: 'btn btn-sm' }, ['Roll Fate (Random Talent)']);
    rollBtn.addEventListener('click', () => {
      spiritRootId = SPIRIT_ROOTS[Math.floor(Math.random() * SPIRIT_ROOTS.length)]!.id;
      constitutionId = CONSTITUTIONS[Math.floor(Math.random() * CONSTITUTIONS.length)]!.id;
      rerender();
    });
    rollRow.appendChild(rollBtn);
    card.appendChild(rollRow);

    // Backgrounds
    card.appendChild(h('label', { className: 'field-label spacer-top' }, ['Origin / Background']));
    const bgGrid = h('div', { className: 'creation-grid' });
    for (const bg of BACKGROUNDS) {
      const el = h('button', {
        type: 'button',
        className: `choice-card ${bg.id === backgroundId ? 'selected' : ''}`,
      });
      el.innerHTML = `<div class="card-title">${esc(bg.name)}</div><div class="muted">${esc(bg.description)}</div><div class="muted" style="margin-top:4px;color:var(--jade-accent)">Path: ${esc(bg.preferredPath)} · Stones: ${bg.startingStones}</div>`;
      el.addEventListener('click', () => {
        backgroundId = bg.id;
        primaryPath = bg.preferredPath;
        rerender();
      });
      bgGrid.appendChild(el);
    }
    card.appendChild(bgGrid);

    // Talent dropdowns
    const talentRow = h('div', { className: 'creation-grid spacer-top' });
    const rootSel = h('select', {}, SPIRIT_ROOTS.map((r) =>
      h('option', { value: r.id, selected: r.id === spiritRootId }, [`${r.name} [${r.grade.toUpperCase()}] ×${r.cultivationMult}`]),
    ));
    rootSel.addEventListener('change', () => { spiritRootId = rootSel.value; rerender(); });
    const rootDef = SPIRIT_ROOTS.find((r) => r.id === spiritRootId)!;
    talentRow.appendChild(h('div', {}, [
      h('label', { className: 'field-label' }, ['Spirit Root']),
      rootSel,
      h('div', { className: 'muted', style: 'margin-top:4px' }, [rootDef.description]),
    ]));

    const consSel = h('select', {}, CONSTITUTIONS.map((c) =>
      h('option', { value: c.id, selected: c.id === constitutionId }, [`${c.name} [${c.grade.toUpperCase()}]`]),
    ));
    consSel.addEventListener('change', () => { constitutionId = consSel.value; rerender(); });
    const consDef = CONSTITUTIONS.find((c) => c.id === constitutionId)!;
    talentRow.appendChild(h('div', {}, [
      h('label', { className: 'field-label' }, ['Constitution']),
      consSel,
      h('div', { className: 'muted', style: 'margin-top:4px' }, [consDef.description]),
    ]));

    const pathSel = h('select', {}, PATHS.map((p) =>
      h('option', { value: p.id, selected: p.id === primaryPath }, [`${p.glyph} ${p.name} Path`]),
    ));
    pathSel.addEventListener('change', () => { primaryPath = pathSel.value as PathId; rerender(); });
    const pathDef = PATHS.find((p) => p.id === primaryPath)!;
    talentRow.appendChild(h('div', {}, [
      h('label', { className: 'field-label' }, ['Primary Dao Path']),
      pathSel,
      h('div', { className: 'muted', style: 'margin-top:4px' }, [pathDef.description]),
    ]));
    card.appendChild(talentRow);

    const startRow = h('div', { className: 'row-flex spacer-top', style: 'justify-content:flex-end;' });
    const startBtn = h('button', { className: 'btn btn-gold' }, ['Step Into the Nine-Petal Continent']);
    startBtn.addEventListener('click', () => {
      engine.newGame({ name, gender, backgroundId, spiritRootId, constitutionId, primaryPath, seedLabel });
      onCreated();
    });
    startRow.appendChild(startBtn);
    card.appendChild(startRow);
  };

  rerender();
  wrap.appendChild(card);
  return wrap;
}
